import { createServerFn } from "@tanstack/react-start";

// The Mapbox public token is kept out of the repo: it lives in the Lovable secret
// MAPBOX_PUBLIC_TOKEN and is handed to the browser at runtime (it is a pk.* token,
// meant for browsers; restrict it to this site's URLs in Mapbox).
export const getMapboxToken = createServerFn({ method: "GET" }).handler(async () => {
  return cleanMapboxToken(process.env["MAPBOX_PUBLIC_TOKEN"]);
});

/**
 * Tolerates how secrets get pasted: surrounding quotes or spaces, or a whole
 * `MAPBOX_PUBLIC_TOKEN=pk...` line. Returns the pk.* token, or the trimmed raw value
 * when there is none (so the map can say the secret holds the wrong kind of token).
 */
export function cleanMapboxToken(raw: string | undefined): string {
  const v = (raw ?? "").trim();
  const m = v.match(/pk\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/);
  return m ? m[0] : v.replace(/^["']|["']$/g, "");
}
