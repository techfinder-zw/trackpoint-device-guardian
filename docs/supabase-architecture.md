# TrackPoint — Lovable Cloud (Supabase) architecture

Schema: [`trackpoint-schema.sql`](./trackpoint-schema.sql), applied by Lovable as one migration.

## Access model
- One owner account (email + password). Every row has `owner_id`; RLS is `owner_id = auth.uid()`.
- The browser uses only the publishable key. No service-role key anywhere.
- Phones never sign in. Each device has a random 256-bit token (only its SHA-256 is stored).
  The phone calls `device_checkin(p_token, p_payload)`, a `security definer` function granted to `anon`,
  which verifies the token and writes on the device's behalf.

## Tables
| Table | Written by | Purpose |
| --- | --- | --- |
| devices | `register_device()`, owner (name / lost_mode / interval) , check-in | one row per phone + latest status |
| location_points | check-in | GPS history (30-day retention) |
| device_status | check-in | battery / network per check-in (battery chart) |
| health_snapshots | check-in | temperature, storage, memory, uptime |
| security_events | check-in | SIM change, geofence enter/exit, failed unlock codes, remote lock, boot |
| notifications | check-in | warning + critical alerts, low battery |
| geofences, geofence_devices | owner | zones; enter/exit evaluated at each check-in |
| device_commands | owner inserts, check-in delivers + acks | `ring`, `lock` |

## RPCs
- `register_device(name) -> (new_device_id, device_token)`: token shown once.
- `rotate_device_token(device_id) -> token`: old token stops working.
- `device_checkin(token, payload) -> {ok, device_id, name, lost_mode, interval_s, commands[]}`:
  payload shape is documented at the top of the function. Lost mode forces `interval_s = 60`.

## Phone side
The Night Lock Android app (separate repo) runs a foreground location service that checks in on the
returned interval, queues locations while offline, and runs `ring` / `lock` commands. A remote lock can
only be lifted with a challenge-response code generated on the owner's PC.

## Verified
The schema and a full check-in scenario (tokens, RLS isolation, SIM change, low battery, geofence exit,
command delivery + ack, lost mode) were run against `supabase/postgres:17.6.1` before first apply.
