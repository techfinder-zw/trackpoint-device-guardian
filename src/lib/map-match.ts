// Snap a raw GPS trace to the road network using Mapbox's Map Matching API,
// so a track follows roads instead of drawing straight lines between fixes.
// Returns road-following coordinates, or null to fall back to the raw line.
//
// Note: between widely-spaced fixes (the device reports every ~15 min) the API
// *infers* the most likely road route — it looks like real GPS but the segment
// between two distant points is a best guess, not the exact path travelled.
// Denser sampling on the device is what makes it exact.

type LngLat = [number, number];

const PROFILE = "driving"; // road-following; carried phones usually travel by road
const MAX_COORDS = 100; // Mapbox Map Matching hard limit per request
const SEARCH_RADIUS_M = 25; // GPS fuzziness allowed when snapping each fix

/**
 * @param coords  [lng, lat] fixes in chronological order (oldest first)
 * @param token   a Mapbox public token
 * @returns       snapped [lng, lat] positions, or null if matching wasn't possible
 */
export async function matchToRoads(coords: LngLat[], token: string): Promise<LngLat[] | null> {
  if (coords.length < 2 || !token) return null;

  // Split into <=100-point chunks, overlapping by one point so the pieces join.
  const chunks: LngLat[][] = [];
  for (let i = 0; i < coords.length; i += MAX_COORDS - 1) {
    const chunk = coords.slice(i, i + MAX_COORDS);
    if (chunk.length >= 2) chunks.push(chunk);
    if (i + MAX_COORDS >= coords.length) break;
  }

  const out: LngLat[] = [];
  for (const chunk of chunks) {
    const pathParam = chunk.map((c) => `${c[0]},${c[1]}`).join(";");
    const radiuses = chunk.map(() => SEARCH_RADIUS_M).join(";");
    const url =
      `https://api.mapbox.com/matching/v5/mapbox/${PROFILE}/${pathParam}` +
      `?geometries=geojson&overview=full&tidy=true&radiuses=${radiuses}` +
      `&access_token=${encodeURIComponent(token)}`;

    let res: Response;
    try {
      res = await fetch(url);
    } catch {
      return null; // network error -> fall back to the raw line
    }
    if (!res.ok) return null;

    const data: {
      code?: string;
      matchings?: { geometry?: { coordinates?: LngLat[] } }[];
    } = await res.json();
    if (data.code !== "Ok" || !data.matchings?.length) return null;

    const line = data.matchings[0]?.geometry?.coordinates;
    if (!line?.length) return null;
    // Drop the duplicated join point when stitching chunks together.
    out.push(...(out.length ? line.slice(1) : line));
  }

  return out.length > 1 ? out : null;
}
