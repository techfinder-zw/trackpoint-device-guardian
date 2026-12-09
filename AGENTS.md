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
- Pages read data only through `dataSource` (src/lib/data/source.ts) via query options in src/lib/data/queries.ts; why: swapping demo data for Lovable Cloud touches one file.
- Demo data must stay visibly labelled (DemoBadge / map "not real GPS"); why: demo locations must never look like real GPS.
- Every table gets owner_id + RLS `owner_id = auth.uid()`; proposed schema in docs/supabase-architecture.md, not yet created; why: single owner now, many devices per owner.
- Selected device lives in DeviceProvider context (components/app/device-context.tsx); why: shared by top bar and every page.
- App is dark-only (`dark` class on <html>), tokens in src/styles.css incl. success/warning/info and map-*.
