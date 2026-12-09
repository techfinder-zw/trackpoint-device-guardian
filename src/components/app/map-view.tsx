import { useMemo, useState } from "react";
import { Crosshair, Minus, Plus } from "lucide-react";
import type { Geofence, LocationPoint } from "@/lib/data/types";
import { DemoBadge } from "./bits";
import { cn } from "@/lib/utils";

export interface MapMarker { id: string; lat: number; lng: number; label: string; tone?: "primary" | "muted" | "warning" }

/**
 * Interactive map placeholder: projects points onto a stylised SVG grid.
 * Swap for a real map library (e.g. MapLibre) later; the props stay the same.
 */
export function MapView({
  markers = [], path = [], geofences = [], selectedId, onSelect, className, height = 420,
}: {
  markers?: MapMarker[]; path?: LocationPoint[]; geofences?: Geofence[];
  selectedId?: string | undefined; onSelect?: (id: string) => void; className?: string; height?: number;
}) {
  const [zoom, setZoom] = useState(1);
  const all = [...markers, ...path, ...geofences];
  const bounds = useMemo(() => {
    if (!all.length) return { minLat: 51.48, maxLat: 51.52, minLng: -0.15, maxLng: -0.09 };
    const lats = all.map((p) => p.lat), lngs = all.map((p) => p.lng);
    const pad = 0.006;
    return { minLat: Math.min(...lats) - pad, maxLat: Math.max(...lats) + pad, minLng: Math.min(...lngs) - pad, maxLng: Math.max(...lngs) + pad };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(all.map((p) => [p.lat, p.lng]))]);
  const proj = (lat: number, lng: number) => ({
    x: ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * 1000,
    y: (1 - (lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * 600,
  });
  const metersToUnits = (m: number) => (m / 111_000 / (bounds.maxLat - bounds.minLat)) * 600;
  const pathD = path.map((p, i) => { const { x, y } = proj(p.lat, p.lng); return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`; }).join(" ");

  return (
    <div className={cn("relative overflow-hidden rounded-xl border border-border bg-map-bg", className)} style={{ height }}>
      <div className="absolute inset-0 bg-map-grid" />
      <svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full transition-transform duration-300" style={{ transform: `scale(${zoom})` }}>
        <path d="M-20,420 C200,380 320,520 560,470 S900,380 1020,430 L1020,620 L-20,620 Z" className="fill-map-water" />
        <rect x="610" y="90" width="170" height="120" rx="16" className="fill-map-park" />
        <rect x="120" y="140" width="110" height="90" rx="14" className="fill-map-park" />
        {[120, 260, 380, 520].map((y) => <line key={y} x1="0" x2="1000" y1={y} y2={y - 40} className="stroke-map-road" strokeWidth="8" />)}
        {[180, 420, 700, 880].map((x) => <line key={x} y1="0" y2="600" x1={x} x2={x + 30} className="stroke-map-road" strokeWidth="8" />)}
        {geofences.map((g) => { const { x, y } = proj(g.lat, g.lng); const r = Math.max(18, metersToUnits(g.radiusM)); return (
          <g key={g.id} opacity={g.active ? 1 : 0.4}>
            <circle cx={x} cy={y} r={r} className="fill-primary/10 stroke-primary" strokeWidth="2" strokeDasharray="6 6" />
            <text x={x} y={y - r - 8} textAnchor="middle" className="fill-foreground text-[14px] font-medium">{g.name}</text>
          </g>
        ); })}
        {pathD && <path d={pathD} fill="none" className="stroke-primary" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />}
        {path.map((p) => { const { x, y } = proj(p.lat, p.lng); const sel = p.id === selectedId; return (
          <circle key={p.id} cx={x} cy={y} r={sel ? 9 : 4} className={cn("cursor-pointer", sel ? "fill-warning stroke-background" : "fill-primary/70")} strokeWidth={sel ? 3 : 0} onClick={() => onSelect?.(p.id)}>
            <title>{p.label}</title>
          </circle>
        ); })}
        {markers.map((m) => { const { x, y } = proj(m.lat, m.lng); const tone = m.tone === "muted" ? "fill-muted-foreground" : m.tone === "warning" ? "fill-warning" : "fill-primary"; return (
          <g key={m.id} className="cursor-pointer" onClick={() => onSelect?.(m.id)}>
            <circle cx={x} cy={y} r="26" className={cn(tone, "opacity-20")} />
            <circle cx={x} cy={y} r="11" className={cn(tone, "stroke-background")} strokeWidth="4" />
            <text x={x} y={y + 40} textAnchor="middle" className="fill-foreground text-[15px] font-semibold">{m.label}</text>
          </g>
        ); })}
      </svg>
      <div className="absolute left-3 top-3"><DemoBadge label="Demo map · not real GPS" /></div>
      <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-lg border border-border bg-popover/90 backdrop-blur">
        <button aria-label="Zoom in" className="p-2 hover:bg-accent" onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}><Plus className="h-4 w-4" /></button>
        <button aria-label="Zoom out" className="border-y border-border p-2 hover:bg-accent" onClick={() => setZoom((z) => Math.max(1, z - 0.25))}><Minus className="h-4 w-4" /></button>
        <button aria-label="Reset view" className="p-2 hover:bg-accent" onClick={() => setZoom(1)}><Crosshair className="h-4 w-4" /></button>
      </div>
      <div className="absolute bottom-3 left-3 rounded-md bg-popover/80 px-2 py-1 font-mono text-[11px] text-muted-foreground backdrop-blur">Map placeholder · zoom {zoom.toFixed(2)}×</div>
    </div>
  );
}
