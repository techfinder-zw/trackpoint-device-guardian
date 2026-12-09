# TrackPoint — Lovable Cloud (Supabase) integration plan

Status: **not created yet.** The app runs on synthetic demo data (`src/lib/data/demo-data.ts`).
Nothing below exists in a database; it is the proposed model, to be created by migration when approved.

## Access model
- Single authenticated owner initially. Every row carries `owner_id uuid references auth.users`.
- RLS on every table: `owner_id = auth.uid()`. Browser uses only the publishable key.
- Service-role key is never used in the browser or committed.
- Devices write via a server endpoint that verifies a per-device token (future).

## Proposed tables (mirror `src/lib/data/types.ts`)
| Table | Key columns |
| --- | --- |
| devices | id, owner_id, name, model, android_version, app_version, last_sync_at |
| device_status | device_id, battery_percent, is_charging, connectivity, signal_strength, reported_at |
| location_points | id, device_id, lat, lng, accuracy_m, speed_kmh, recorded_at |
| health_snapshots | device_id, temperature_c, storage_used_gb, storage_total_gb, memory_used_pct, cpu_pct, recorded_at |
| security_events | id, device_id, type, severity, title, description, occurred_at, resolved |
| geofences | id, owner_id, name, lat, lng, radius_m, alert_on_enter, alert_on_exit, active |
| geofence_devices | geofence_id, device_id |
| notifications | id, owner_id, device_id null, severity, title, body, created_at, read_at |

## Swapping in
Implement `cloudSource: TrackPointDataSource` in `src/lib/data/source.ts` and point `dataSource` at it. Pages need no changes.
