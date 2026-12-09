import { createServerFn } from "@tanstack/react-start";

// The Mapbox public token is kept out of the repo: it lives in the Lovable secret
// MAPBOX_PUBLIC_TOKEN and is handed to the browser at runtime (it is a pk.* token,
// meant for browsers; restrict it to this site's URLs in Mapbox).
export const getMapboxToken = createServerFn({ method: "GET" }).handler(async () => {
  return (process.env["MAPBOX_PUBLIC_TOKEN"] ?? "").trim();
});
