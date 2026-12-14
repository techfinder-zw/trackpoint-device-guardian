// Turn a raw GPS trace into a line that follows roads and paths.
//
// Two Mapbox services are used, picked per stretch of the trace:
// - Map Matching, where fixes are close together: it snaps the recorded trace
//   onto the network, so the line is what the device actually travelled.
// - Directions, where fixes are far apart (the phone was asleep or offline):
//   Map Matching cannot bridge such gaps, so the most likely road route between
//   the two fixes is drawn instead. Those pieces are flagged `estimated`, because
//   the route between the fixes is a best guess, not recorded GPS.
//
// A stretch falls back to a straight (estimated) line only if both services fail.

export type TracePoint = {
  lng: number;
  lat: number;
  speedKmh?: number | null;
  recordedAt?: string | null;
};

export type LngLat = [number, number];
export type RoutePiece = { coords: LngLat[]; estimated: boolean };

type Profile = "driving" | "walking";

const JITTER_M = 30; // fixes closer than this to the last kept one are GPS wobble
const DENSE_M = 250; // legs up to this long are "recorded"; longer ones are gaps
const LONG_LEG_M = 1000; // a gap this long is always routed as a drive
const DRIVE_KMH = 12; // at/above this a leg is treated as driving
const MATCH_MAX = 100; // Map Matching limit per request
const ROUTE_MAX = 25; // Directions limit per request
const SEARCH_RADIUS_M = 40; // GPS fuzziness allowed when snapping each fix

function distM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_000;
  const toRad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toRad;
  const dLng = (b.lng - a.lng) * toRad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Same request = same answer, so selecting a point or refreshing costs nothing.
const cache = new Map<string, Promise<unknown>>();
function getJson(url: string): Promise<unknown> {
  const hit = cache.get(url);
  if (hit) return hit;
  if (cache.size > 400) cache.clear();
  const req = fetch(url)
    .then((res) => (res.ok ? (res.json() as Promise<unknown>) : null))
    .catch(() => null)
    .then((data) => {
      if (data == null) cache.delete(url); // let a failure be retried
      return data;
    });
  cache.set(url, req);
  return req;
}

function chunked<T>(items: T[], max: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length - 1; i += max - 1) out.push(items.slice(i, i + max));
  return out;
}

const coordsParam = (pts: TracePoint[]) => pts.map((p) => `${p.lng},${p.lat}`).join(";");
const straight = (pts: TracePoint[]) => pts.map((p): LngLat => [p.lng, p.lat]);
const append = (out: LngLat[], line: LngLat[]) => out.push(...(out.length ? line.slice(1) : line));

/** Snap a dense run onto the network. Null unless every fix was matched in one piece. */
async function matchRun(pts: TracePoint[], profile: Profile, token: string) {
  const out: LngLat[] = [];
  for (const chunk of chunked(pts, MATCH_MAX)) {
    const data = (await getJson(
      `https://api.mapbox.com/matching/v5/mapbox/${profile}/${coordsParam(chunk)}` +
        `?geometries=geojson&overview=full&tidy=true` +
        `&radiuses=${chunk.map(() => SEARCH_RADIUS_M).join(";")}` +
        `&access_token=${encodeURIComponent(token)}`,
    )) as {
      code?: string;
      tracepoints?: unknown[];
      matchings?: { geometry?: { coordinates?: LngLat[] } }[];
    } | null;
    const line = data?.matchings?.[0]?.geometry?.coordinates;
    if (
      data?.code !== "Ok" ||
      data.matchings?.length !== 1 ||
      !line?.length ||
      data.tracepoints?.some((t) => t == null)
    )
      return null;
    append(out, line);
  }
  return out.length > 1 ? out : null;
}

/** Road route through the given fixes, in order. Null if none was found. */
async function routeRun(pts: TracePoint[], profile: Profile, token: string) {
  const out: LngLat[] = [];
  for (const chunk of chunked(pts, ROUTE_MAX)) {
    const data = (await getJson(
      `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coordsParam(chunk)}` +
        `?geometries=geojson&overview=full&access_token=${encodeURIComponent(token)}`,
    )) as {
      code?: string;
      routes?: { distance?: number; geometry?: { coordinates?: LngLat[] } }[];
    } | null;
    const route = data?.routes?.[0];
    const line = route?.geometry?.coordinates;
    if (data?.code !== "Ok" || !line?.length) return null;
    // A route many times longer than the crow-flies distance means a fix snapped
    // to the wrong road; a wild detour is worse than a straight line.
    let direct = 0;
    for (let i = 1; i < chunk.length; i++) direct += distM(chunk[i - 1]!, chunk[i]!);
    if ((route?.distance ?? 0) > direct * 5 + 2000) return null;
    append(out, line);
  }
  return out.length > 1 ? out : null;
}

/**
 * @param points  fixes in chronological order (oldest first)
 * @param token   a Mapbox public token
 * @returns       line pieces in travel order, or null if there is no movement to draw
 */
export async function snapRoute(points: TracePoint[], token: string): Promise<RoutePiece[] | null> {
  if (!token) return null;
  // Drop GPS wobble: a phone lying still reports a cloud of fixes, not a journey.
  const pts: TracePoint[] = [];
  for (const p of points) {
    const last = pts[pts.length - 1];
    if (!last || distM(last, p) >= JITTER_M) pts.push(p);
  }
  if (pts.length < 2) return null;

  // Describe each leg between consecutive fixes.
  const legs = pts.slice(1).map((b, i) => {
    const a = pts[i]!;
    const d = distM(a, b);
    let kmh = b.speedKmh ?? 0;
    if (!(kmh > 0) && a.recordedAt && b.recordedAt) {
      const dt = (new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()) / 1000;
      if (dt > 0) kmh = (d / dt) * 3.6;
    }
    return { dense: d <= DENSE_M, driving: d > LONG_LEG_M || kmh >= DRIVE_KMH };
  });
  // A single close-together leg is not a trace worth matching: route it.
  const kind = legs.map((l, i) =>
    l.dense && (legs[i - 1]?.dense || legs[i + 1]?.dense) ? "match" : "route",
  );

  // Group consecutive legs that are handled the same way.
  const sections: { match: boolean; driving: boolean; from: number; to: number }[] = [];
  legs.forEach((l, i) => {
    const match = kind[i] === "match";
    const last = sections[sections.length - 1];
    if (last && last.match === match && (match || last.driving === l.driving)) last.to = i + 1;
    else sections.push({ match, driving: l.driving, from: i, to: i + 1 });
  });

  const pieces: RoutePiece[] = [];
  for (const s of sections) {
    const run = pts.slice(s.from, s.to + 1);
    const runLegs = legs.slice(s.from, s.to);
    const driving = s.match
      ? runLegs.filter((l) => l.driving).length * 2 > runLegs.length
      : s.driving;
    const profile: Profile = driving ? "driving" : "walking";
    let coords: LngLat[] | null = s.match ? await matchRun(run, profile, token) : null;
    coords ??= await routeRun(run, profile, token);
    if (!coords && !driving) coords = await routeRun(run, "driving", token);
    const gap = runLegs.some((l) => !l.dense);
    const estimated = gap || !coords;
    coords ??= straight(run);
    // Keep the line unbroken where one piece ends on a different road than the next starts.
    const prevEnd = pieces[pieces.length - 1]?.coords.at(-1);
    if (prevEnd) coords = [prevEnd, ...coords];
    pieces.push({ coords, estimated });
  }
  return pieces;
}
