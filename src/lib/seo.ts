export const pageHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} · TrackPoint` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · TrackPoint` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
