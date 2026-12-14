// Snap a raw GPS trace to the road/path network using Mapbox's Map Matching API,
// so a track follows streets and footpaths instead of drawing straight lines
// between fixes.
//
// The trace is split into runs of similar movement — driving vs walking (idle is
// folded into walking, since a stationary cluster snaps to the nearest path) — and
// each run is matched with the profile that fits, so a journey that drives then
// walks gets roads for the drive and footpaths for the walk. Each run falls back
// to its raw segment if matching fails, and the whole thing returns null only if
// nothing could be drawn.
//
// Note: between widely-spaced fixes the API *infers* the most likely route — it
// looks like real GPS but a long gap is a best guess. Dense sampling on the device
// (it reports fast while moving) is what makes it exact.

export type TracePoint = {
  lng: number;
  lat: number;
  speedKmh?: number | null;
  recordedAt?: string | null;
};

type LngLat = [number, number];

const DRIVE_KMH = 12; // at/above this a run is treated as driving (roads)
const MAX_COORDS = 100; // Mapbox Map Matching hard limit per request
const SEARCH_RADIUS_M = 25; // GPS fuzziness allowed when snapping each fix

function distM(a: TracePoint, b: TracePoint): number {
  const R = 6_371_000;
  const toRad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toRad;
  const dLng = (b.lng - a.lng) * toRad;
  const la1 = a.lat * toRad;
  const la2 = b.lat * toRad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Speed at point i: the reported GPS speed, or derived from distance/time. */
function speedAt(pts: TracePoint[], i: number): number {
  const p = pts[i]!;
  if (p.speedKmh != null && p.speedKmh > 0) return p.speedKmh;
  const prev = pts[i - 1];
  if (i > 0 && prev && p.recordedAt && prev.recordedAt) {
    const dt = (new Date(p.recordedAt).getTime() - new Date(prev.recordedAt).getTime()) / 1000;
    if (dt > 0) return (distM(prev, p) / dt) * 3.6;
  }
  return 0;
}

/** Match one same-profile run (chunked to the 100-point API limit). */
async function matchRun(
  run: TracePoint[],
  profile: "driving" | "walking",
  token: string,
): Promise<LngLat[] | null> {
  const chunks: TracePoint[][] = [];
  for (let i = 0; i < run.length; i += MAX_COORDS - 1) {
    const chunk = run.slice(i, i + MAX_COORDS);
    if (chunk.length >= 2) chunks.push(chunk);
    if (i + MAX_COORDS >= run.length) break;
  }
  const out: LngLat[] = [];
  for (const chunk of chunks) {
    const pathParam = chunk.map((c) => `${c.lng},${c.lat}`).join(";");
    const radiuses = chunk.map(() => SEARCH_RADIUS_M).join(";");
    const url =
      `https://api.mapbox.com/matching/v5/mapbox/${profile}/${pathParam}` +
      `?geometries=geojson&overview=full&tidy=true&radiuses=${radiuses}` +
      `&access_token=${encodeURIComponent(token)}`;
    let res: Response;
    try {
      res = await fetch(url);
    } catch {
      return null;
    }
    if (!res.ok) return null;
    const data: {
      code?: string;
      matchings?: { geometry?: { coordinates?: LngLat[] } }[];
    } = await res.json();
    if (data.code !== "Ok" || !data.matchings?.length) return null;
    const line = data.matchings[0]?.geometry?.coordinates;
    if (!line?.length) return null;
    out.push(...(out.length ? line.slice(1) : line));
  }
  return out.length > 1 ? out : null;
}

/**
 * @param points  fixes in chronological order (oldest first)
 * @param token   a Mapbox public token
 * @returns       snapped [lng, lat] positions, or null if nothing could be drawn
 */
export async function matchToRoads(points: TracePoint[], token: string): Promise<LngLat[] | null> {
  if (points.length < 2 || !token) return null;

  // Classify each point as driving or not, then group consecutive same-mode runs.
  const driving = points.map((_, i) => speedAt(points, i) >= DRIVE_KMH);
  if (points.length > 1) driving[0] = driving[1]!; // first fix has no speed of its own

  const runs: { driving: boolean; pts: TracePoint[] }[] = [];
  points.forEach((pt, i) => {
    const last = runs[runs.length - 1];
    if (last && last.driving === driving[i]) last.pts.push(pt);
    else runs.push({ driving: driving[i]!, pts: [pt] });
  });
  // Absorb single-point runs (brief GPS blips) into the previous run.
  for (let i = 1; i < runs.length; i++) {
    if (runs[i]!.pts.length === 1) {
      runs[i - 1]!.pts.push(...runs[i]!.pts);
      runs.splice(i, 1);
      i--;
    }
  }

  const out: LngLat[] = [];
  let prevLast: TracePoint | null = null;
  for (const run of runs) {
    // Overlap one point with the previous run so the pieces join seamlessly.
    const seg = prevLast ? [prevLast, ...run.pts] : run.pts;
    prevLast = run.pts[run.pts.length - 1] ?? prevLast;
    if (seg.length < 2) continue;
    const matched = await matchRun(seg, run.driving ? "driving" : "walking", token);
    const piece: LngLat[] = matched ?? seg.map((p): LngLat => [p.lng, p.lat]);
    out.push(...(out.length ? piece.slice(1) : piece));
  }

  return out.length > 1 ? out : null;
}
