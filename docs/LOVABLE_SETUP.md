# Connecting the backend (one-time, in Lovable)

1. In the Lovable editor, enable **Cloud** for this project.
2. Send Lovable this prompt:

> Apply `docs/trackpoint-schema.sql` as a single database migration exactly as written. Do not rename,
> add or remove any table, column, policy or function: the Android app and `src/lib/data/cloud-source.ts`
> depend on these exact names. Enable email + password sign-in. Do not change any file under `src/` and
> do not add demo data. After the migration, make sure `.env` contains `VITE_SUPABASE_URL` and
> `VITE_SUPABASE_PUBLISHABLE_KEY`.

3. In Lovable → Secrets, add `MAPBOX_PUBLIC_TOKEN` = your Mapbox public token (`pk.…`).
   It is served to the map at runtime and never committed. In Mapbox, restrict it to this site's URLs.
4. Open the app, create the owner account, then (in Cloud → Auth settings) turn off new sign-ups.
5. Devices → Add device → copy the token, and load it onto the phone with
   `python tools\nightlock_code.py tracker <token>` from the Night Lock folder.
