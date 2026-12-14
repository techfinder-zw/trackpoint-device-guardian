import { useEffect, useMemo, useRef, useState } from "react";
import "mapbox-gl/dist/mapbox-gl.css";
import type { GeoJSONSource, LngLatBoundsLike, Map as MapboxMap, Marker } from "mapbox-gl";
import { Crosshair, MapPinOff } from "lucide-react";
import type { Geofence, LocationPoint } from "@/lib/data/types";
import { MAPBOX_STYLE, MAPBOX_TOKEN_DEV } from "@/lib/config";
import { getMapboxToken } from "@/lib/mapbox-token";
import { snapRoute } from "@/lib/map-match";

import { cn } from "@/lib/utils";

// Fetched once per page load and shared by every map. Never hangs: a stalled or
// failed request resolves with the reason, so the map can show it.
let tokenPromise: Promise<{ token: string; problem?: string }> | null = null;
const loadToken = () =>
  (tokenPromise ??= Promise.race([
    getMapboxToken().then(
      (token) => ({ token }),
      (err: unknown) => {
        tokenPromise = null; // allow a retry on the next mount
        return {
          token: "",
          problem: `the server didn't return the Mapbox token (${err instanceof Error ? err.message : String(err)})`,
        };
      },
    ),
    new Promise<{ token: string; problem: string }>((resolve) =>
      setTimeout(() => {
        tokenPromise = null;
        resolve({ token: "", problem: "the server took too long to return the Mapbox token" });
      }, 12_000),
    ),
  ]));

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  tone?: "primary" | "muted" | "warning";
}

type ZoneLike = Pick<Geofence, "id" | "name" | "lat" | "lng" | "radiusM" | "active">;

type SourceData = Parameters<GeoJSONSource["setData"]>[0];
const EMPTY: SourceData = { type: "FeatureCollection", features: [] };
// Default view before any data: Harare.
const DEFAULT_CENTER: [number, number] = [31.05, -17.83];

function circleRing(lat: number, lng: number, radiusM: number, steps = 64): [number, number][] {
  const ring: [number, number][] = [];
  const kLat = 111_320;
  const kLng = 111_320 * Math.cos((lat * Math.PI) / 180);
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    ring.push([lng + (radiusM * Math.cos(a)) / kLng, lat + (radiusM * Math.sin(a)) / kLat]);
  }
  return ring;
}

/**
 * Mapbox GL map. Markers = current device positions, path = location history
 * (newest first, as the data layer returns it), geofences = zone circles.
 * mapbox-gl is loaded in the browser only (it needs `window`).
 */
export function MapView({
  markers = [],
  path = [],
  geofences = [],
  selectedId,
  onSelect,
  onMapClick,
  className,
  height = 420,
}: {
  markers?: MapMarker[];
  path?: LocationPoint[];
  geofences?: ZoneLike[];
  selectedId?: string | undefined;
  onSelect?: (id: string) => void;
  onMapClick?: ((p: { lat: number; lng: number }) => void) | undefined;
  className?: string;
  height?: number;
}) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapboxMap | null>(null);
  const libRef = useRef<typeof import("mapbox-gl").default | null>(null);
  const markerObjs = useRef<Marker[]>([]);
  const lastFit = useRef("");
  const tokenRef = useRef("");
  const matchReq = useRef(0);
  const handlers = useRef({ onSelect, onMapClick });
  handlers.current = { onSelect, onMapClick };
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasEstimated, setHasEstimated] = useState(false);

  // Create the map once.
  useEffect(() => {
    if (!el.current) return;
    let cancelled = false;
    let map: MapboxMap | undefined;
    // Whatever stage it stalls at, stop pulsing and say so.
    const watchdog = setTimeout(() => {
      if (!cancelled && !mapRef.current)
        setError(
          (prev) => prev ?? "The map didn't finish loading. Check your connection and reload.",
        );
    }, 25_000);
    void (async () => {
      try {
        const got: { token: string; problem?: string } = MAPBOX_TOKEN_DEV
          ? { token: MAPBOX_TOKEN_DEV }
          : await loadToken();
        const token = got.token;
        if (cancelled) return;
        if (got.problem) {
          setError(got.problem.charAt(0).toUpperCase() + got.problem.slice(1));
          return;
        }
        if (!token) {
          setError("Mapbox token not configured (Lovable secret MAPBOX_PUBLIC_TOKEN)");
          return;
        }
        if (!token.startsWith("pk.")) {
          setError(
            "MAPBOX_PUBLIC_TOKEN doesn't hold a Mapbox public token (it should start with pk.)",
          );
          return;
        }
        const mapboxgl = (await import("mapbox-gl")).default;
        if (cancelled || !el.current) return;
        mapboxgl.accessToken = token;
        tokenRef.current = token;
        map = new mapboxgl.Map({
          container: el.current,
          style: MAPBOX_STYLE,
          center: DEFAULT_CENTER,
          zoom: 11,
        });
        map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
        map.on("load", () => {
          if (!map) return;
          map.addSource("zones", { type: "geojson", data: EMPTY });
          map.addLayer({
            id: "zones-fill",
            type: "fill",
            source: "zones",
            paint: {
              "fill-color": "#6d83f2",
              "fill-opacity": ["case", ["get", "active"], 0.14, 0.05],
            },
          });
          map.addLayer({
            id: "zones-line",
            type: "line",
            source: "zones",
            paint: {
              "line-color": "#6d83f2",
              "line-width": 2,
              "line-dasharray": [2, 2],
              "line-opacity": ["case", ["get", "active"], 1, 0.4],
            },
          });
          map.addLayer({
            id: "zones-label",
            type: "symbol",
            source: "zones",
            layout: { "text-field": ["get", "name"], "text-size": 12, "text-offset": [0, 0] },
            paint: {
              "text-color": "#e5e7eb",
              "text-halo-color": "#0b0d12",
              "text-halo-width": 1.5,
            },
          });
          map.addSource("path", { type: "geojson", data: EMPTY });
          map.addLayer({
            id: "path-line",
            type: "line",
            source: "path",
            filter: ["!", ["to-boolean", ["get", "estimated"]]],
            layout: { "line-cap": "round", "line-join": "round" },
            paint: { "line-color": "#6d83f2", "line-width": 3, "line-opacity": 0.7 },
          });
          // Road route guessed across a gap between check-ins: dashed, so it is
          // never mistaken for recorded GPS.
          map.addLayer({
            id: "path-estimated",
            type: "line",
            source: "path",
            filter: ["to-boolean", ["get", "estimated"]],
            layout: { "line-join": "round" },
            paint: {
              "line-color": "#6d83f2",
              "line-width": 3,
              "line-opacity": 0.7,
              "line-dasharray": [1.5, 1.5],
            },
          });
          map.addSource("points", { type: "geojson", data: EMPTY });
          map.addLayer({
            id: "points",
            type: "circle",
            source: "points",
            paint: {
              "circle-radius": ["case", ["get", "selected"], 8, 4],
              "circle-color": ["case", ["get", "selected"], "#f59e0b", "#6d83f2"],
              "circle-stroke-color": "#0b0d12",
              "circle-stroke-width": ["case", ["get", "selected"], 3, 1],
            },
          });
          map.on("click", "points", (e) => {
            const f = e.features?.[0] as
              { properties?: Record<string, unknown> | null } | undefined;
            const id = f?.properties?.["id"] as string | undefined;
            if (id) handlers.current.onSelect?.(id);
          });
          map.on("mouseenter", "points", () => {
            if (map) map.getCanvas().style.cursor = "pointer";
          });
          map.on("mouseleave", "points", () => {
            if (map) map.getCanvas().style.cursor = "";
          });
          map.on("click", (e) =>
            handlers.current.onMapClick?.({ lat: e.lngLat.lat, lng: e.lngLat.lng }),
          );
          mapRef.current = map;
          libRef.current = mapboxgl;
          setReady(true);
        });
        map.on("load", () => clearTimeout(watchdog));
        map.on("error", (e) => {
          // HTTP/2 responses carry no status text, so read the status code too.
          const err = (e as { error?: { message?: string; status?: number } }).error;
          const status = err?.status ?? 0;
          const msg = String(err?.message ?? "");
          if (status === 401 || /token|unauthori[sz]ed/i.test(msg)) {
            setError("Mapbox rejected the access token (401). Re-check MAPBOX_PUBLIC_TOKEN.");
          } else if (status === 403 || /forbidden/i.test(msg)) {
            setError(
              "Mapbox blocked this site (403). Add this site's URL to the token's allowed URLs.",
            );
          } else if (!mapRef.current) {
            // Before the first load any error is fatal; afterwards (a tile hiccup) it isn't.
            setError(
              `Map failed to load${status ? ` (HTTP ${status})` : ""}${msg ? `: ${msg}` : ""}`,
            );
          }
          console.error("[map]", err ?? e);
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Map failed to load");
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(watchdog);
      markerObjs.current.forEach((m) => m.remove());
      markerObjs.current = [];
      map?.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, []);

  useEffect(() => {
    if (onMapClick && mapRef.current) mapRef.current.getCanvas().style.cursor = "crosshair";
  }, [onMapClick, ready]);

  const fitKey = useMemo(
    () =>
      [
        markers.map((m) => m.id).join(","),
        path[0]?.deviceId ?? "",
        path.length > 0,
        geofences.map((g) => g.id).join(","),
      ].join("|"),
    [markers, path, geofences],
  );

  const bounds = useMemo((): LngLatBoundsLike | null => {
    const pts: [number, number][] = [
      ...markers.map((m): [number, number] => [m.lng, m.lat]),
      ...path.map((p): [number, number] => [p.lng, p.lat]),
      ...geofences.flatMap((g) => circleRing(g.lat, g.lng, g.radiusM, 8)),
    ];
    if (!pts.length) return null;
    const lngs = pts.map((p) => p[0]),
      lats = pts.map((p) => p[1]);
    return [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ];
  }, [markers, path, geofences]);

  const fit = (animate: boolean) => {
    const map = mapRef.current;
    if (!map || !bounds) return;
    map.fitBounds(bounds, { padding: 60, maxZoom: 16, animate, duration: animate ? 600 : 0 });
  };

  // Push data into the map whenever it changes.
  useEffect(() => {
    const map = mapRef.current;
    const mapboxgl = libRef.current;
    if (!ready || !map || !mapboxgl) return;

    (map.getSource("zones") as GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: geofences.map((g) => ({
        type: "Feature",
        properties: { id: g.id, name: g.name, active: g.active },
        geometry: { type: "Polygon", coordinates: [circleRing(g.lat, g.lng, g.radiusM)] },
      })),
    });
    (map.getSource("points") as GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: path.map((p) => ({
        type: "Feature",
        properties: { id: p.id, selected: p.id === selectedId },
        geometry: { type: "Point", coordinates: [p.lng, p.lat] },
      })),
    });

    markerObjs.current.forEach((m) => m.remove());
    markerObjs.current = markers.map((m) => {
      const tone = m.tone === "muted" ? "#9ca3af" : m.tone === "warning" ? "#f59e0b" : "#6d83f2";
      const node = document.createElement("button");
      node.type = "button";
      node.setAttribute("aria-label", m.label);
      node.style.cssText =
        "display:flex;flex-direction:column;align-items:center;gap:4px;background:none;border:0;cursor:pointer";
      const dot = document.createElement("span");
      dot.style.cssText = `width:18px;height:18px;border-radius:9999px;background:${tone};border:3px solid #0b0d12;box-shadow:0 0 0 8px ${tone}33`;
      const label = document.createElement("span");
      label.textContent = m.label;
      label.style.cssText =
        "font:600 12px Inter,sans-serif;color:#e5e7eb;background:#0b0d12cc;padding:1px 6px;border-radius:6px;white-space:nowrap";
      node.append(dot, label);
      node.addEventListener("click", (ev) => {
        ev.stopPropagation();
        handlers.current.onSelect?.(m.id);
      });
      return new mapboxgl.Marker({ element: node, anchor: "top", offset: [0, -9] })
        .setLngLat([m.lng, m.lat])
        .addTo(map);
    });

    if (lastFit.current !== fitKey) {
      fit(lastFit.current !== "");
      lastFit.current = fitKey;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, markers, path, geofences, selectedId, fitKey]);

  // Draw the track along roads. Keyed on the fixes themselves, so selecting a
  // point or a refresh that brings nothing new doesn't redraw it.
  const pathKey = useMemo(() => path.map((p) => p.id).join(","), [path]);
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const reqId = ++matchReq.current;
    const draw = (pieces: { coords: [number, number][]; estimated: boolean }[]) => {
      (mapRef.current?.getSource("path") as GeoJSONSource | undefined)?.setData({
        type: "FeatureCollection",
        features: pieces.map((piece) => ({
          type: "Feature",
          properties: { estimated: piece.estimated },
          geometry: { type: "LineString", coordinates: piece.coords },
        })),
      });
      setHasEstimated(pieces.some((piece) => piece.estimated));
    };
    if (path.length < 2 || !tokenRef.current) {
      draw([]);
      return;
    }
    // Data arrives newest-first; routing needs chronological (oldest-first) order,
    // with speed + time so it can pick driving (roads) vs walking (footpaths).
    const chronological = [...path].reverse().map((p) => ({
      lng: p.lng,
      lat: p.lat,
      speedKmh: p.speedKmh,
      recordedAt: p.recordedAt,
    }));
    void snapRoute(chronological, tokenRef.current).then((pieces) => {
      if (reqId === matchReq.current) draw(pieces ?? []);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, pathKey]);

  // Pan to a point picked from a list.
  useEffect(() => {
    const map = mapRef.current;
    const p = path.find((x) => x.id === selectedId);
    if (ready && map && p) map.easeTo({ center: [p.lng, p.lat], duration: 500 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, ready]);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-border bg-map-bg",
        className,
      )}
      style={{ height }}
    >
      {/* Inline, not Tailwind's absolute/inset-0: mapbox-gl.css sets .mapboxgl-map
          { position: relative }, which loads later, wins, and collapses the map to 0 px. */}
      <div ref={el} style={{ position: "absolute", inset: 0 }} />
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
          <MapPinOff className="h-6 w-6" />
          <p>Map unavailable: {error}</p>
        </div>
      )}
      {ready && hasEstimated && (
        <div className="absolute left-3 top-3 flex items-center gap-2 rounded-lg border border-border bg-popover/90 px-2.5 py-1.5 text-xs text-muted-foreground backdrop-blur">
          <span className="w-6 border-t-2 border-dashed border-primary" />
          Estimated route between check-ins
        </div>
      )}
      {!error && !ready && <div className="absolute inset-0 animate-pulse bg-muted/30" />}
      {ready && bounds && (
        <button
          aria-label="Fit to data"
          onClick={() => fit(true)}
          className="absolute bottom-8 right-3 rounded-lg border border-border bg-popover/90 p-2 backdrop-blur hover:bg-accent"
        >
          <Crosshair className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
