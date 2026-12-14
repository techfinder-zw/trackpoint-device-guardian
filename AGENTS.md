<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## TrackPoint rules
- Pages read data only through `dataSource` (src/lib/data/source.ts) via query options in src/lib/data/queries.ts, and write through its mutation methods; why: Supabase details stay in src/lib/data/cloud-source.ts.
- No demo or mock data. Anything a device hasn't reported is null and shown as "—"; why: this is a real anti-theft tracker, a made-up location is worse than none.
- Schema lives in docs/trackpoint-schema.sql and is applied by Lovable as a migration, unchanged. Change it by editing that file and asking Lovable to apply the difference; why: the Night Lock Android app calls `device_checkin` with exactly these names.
- Every table has owner_id + RLS `owner_id = auth.uid()`. Phones never sign in: they call `device_checkin(token, payload)` (security definer) with the publishable key; only the token's SHA-256 is stored. Never use a service-role key.
- The whole app sits behind AuthGate (components/app/auth-gate.tsx): single owner, email + password.
- Map is Mapbox GL (components/app/map-view.tsx), loaded client-side only. The token is never committed (GitHub push protection blocks it): production reads the Lovable secret MAPBOX_PUBLIC_TOKEN through the getMapboxToken server function (src/lib/mapbox-token.ts); local dev uses VITE_MAPBOX_ACCESS_TOKEN in .env.local.
- Tracks are drawn through `snapRoute` (src/lib/map-match.ts): Map Matching for closely spaced fixes, Directions across gaps, and gap pieces are flagged `estimated` and drawn dashed; why: a guessed route must never look like recorded GPS.
- Selected device lives in DeviceProvider context (components/app/device-context.tsx); why: shared by top bar and every page.
- App is dark-only (`dark` class on <html>), tokens in src/styles.css incl. success/warning/info and map-*.
- Lovable Cloud grants nothing on new tables by default: when applying a new part of docs/trackpoint-schema.sql, append the matching `grant ... to authenticated` lines to that file and apply them in the same migration; why: RLS policies alone leave the owner with "permission denied".
