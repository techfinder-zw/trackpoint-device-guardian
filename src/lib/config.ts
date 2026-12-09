// Mapbox public token: never committed. Local dev reads VITE_MAPBOX_ACCESS_TOKEN from
// .env.local (git-ignored); the deployed app gets it from the Lovable secret
// MAPBOX_PUBLIC_TOKEN via getMapboxToken() (src/lib/mapbox-token.ts).
export const MAPBOX_TOKEN_DEV: string =
  (import.meta.env["VITE_MAPBOX_ACCESS_TOKEN"] as string | undefined) ?? "";

export const MAPBOX_STYLE = "mapbox://styles/mapbox/dark-v11";

/** A device is "online" if it checked in within ~2 report intervals, "idle" within 6 h. */
export function deviceStatusFor(
  lastSyncAt: string | null,
  intervalS: number,
  lostMode: boolean,
  now = Date.now(),
) {
  if (!lastSyncAt) return "offline" as const;
  const age = (now - new Date(lastSyncAt).getTime()) / 1000;
  const expected = lostMode ? 60 : intervalS;
  if (age <= expected * 2 + 120) return "online" as const;
  if (age <= 6 * 3600) return "idle" as const;
  return "offline" as const;
}
