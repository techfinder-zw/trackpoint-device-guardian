-- =============================================================================
-- TrackPoint schema v1 — apply as ONE migration, unchanged (names are used by
-- src/lib/data/cloud-source.ts and by the Night Lock Android app).
--
-- Access model
--  * The signed-in owner reads/writes only their own rows (RLS owner_id = auth.uid()).
--  * Phones never sign in. Each device has a random 256-bit token; only its
--    SHA-256 is stored. Phones call device_checkin(token, payload) with the
--    publishable key; the function verifies the token and writes on its behalf.
--  * No service-role key is used anywhere.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.devices (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name              text not null check (char_length(name) between 1 and 60),
  model             text not null default '',
  android_version   text not null default '',
  app_version       text not null default '',
  token_hash        text not null unique,
  lost_mode         boolean not null default false,
  report_interval_s integer not null default 900 check (report_interval_s between 60 and 86400),
  battery_percent   smallint,
  is_charging       boolean,
  connectivity      text check (connectivity in ('wifi', 'cellular', 'offline')),
  signal_strength   smallint,
  sim_fingerprint   text,
  last_sync_at      timestamptz,
  created_at        timestamptz not null default now()
);

create table public.location_points (
  id          uuid primary key default gen_random_uuid(),
  device_id   uuid not null references public.devices(id) on delete cascade,
  owner_id    uuid not null references auth.users(id) on delete cascade,
  lat         double precision not null check (lat between -90 and 90),
  lng         double precision not null check (lng between -180 and 180),
  accuracy_m  real,
  speed_kmh   real not null default 0,
  label       text,
  recorded_at timestamptz not null
);
create index location_points_device_time on public.location_points (device_id, recorded_at desc);

create table public.device_status (
  id              bigint generated always as identity primary key,
  device_id       uuid not null references public.devices(id) on delete cascade,
  owner_id        uuid not null references auth.users(id) on delete cascade,
  battery_percent smallint,
  is_charging     boolean,
  connectivity    text check (connectivity in ('wifi', 'cellular', 'offline')),
  signal_strength smallint,
  reported_at     timestamptz not null default now()
);
create index device_status_device_time on public.device_status (device_id, reported_at desc);

create table public.health_snapshots (
  id               bigint generated always as identity primary key,
  device_id        uuid not null references public.devices(id) on delete cascade,
  owner_id         uuid not null references auth.users(id) on delete cascade,
  battery_health   text check (battery_health in ('good', 'fair', 'poor')),
  temperature_c    real,
  storage_used_gb  real,
  storage_total_gb real,
  memory_used_pct  real,
  cpu_pct          real,
  uptime_hours     real,
  recorded_at      timestamptz not null default now()
);
create index health_snapshots_device_time on public.health_snapshots (device_id, recorded_at desc);

create table public.security_events (
  id          uuid primary key default gen_random_uuid(),
  device_id   uuid not null references public.devices(id) on delete cascade,
  owner_id    uuid not null references auth.users(id) on delete cascade,
  type        text not null check (type in (
                'sim_change', 'failed_unlock', 'app_install', 'geofence_exit', 'geofence_enter',
                'tamper', 'remote_lock', 'ring', 'boot', 'lock_escape')),
  severity    text not null check (severity in ('info', 'warning', 'critical')),
  title       text not null,
  description text not null default '',
  occurred_at timestamptz not null default now(),
  resolved    boolean not null default false
);
create index security_events_owner_time on public.security_events (owner_id, occurred_at desc);

create table public.geofences (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 60),
  lat           double precision not null check (lat between -90 and 90),
  lng           double precision not null check (lng between -180 and 180),
  radius_m      integer not null check (radius_m between 25 and 50000),
  alert_on_enter boolean not null default true,
  alert_on_exit  boolean not null default true,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

create table public.geofence_devices (
  geofence_id uuid not null references public.geofences(id) on delete cascade,
  device_id   uuid not null references public.devices(id) on delete cascade,
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  inside      boolean,
  primary key (geofence_id, device_id)
);

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users(id) on delete cascade,
  device_id  uuid references public.devices(id) on delete cascade,
  severity   text not null check (severity in ('info', 'warning', 'critical')),
  title      text not null,
  body       text not null default '',
  created_at timestamptz not null default now(),
  read_at    timestamptz
);
create index notifications_owner_time on public.notifications (owner_id, created_at desc);

create table public.device_commands (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  device_id    uuid not null references public.devices(id) on delete cascade,
  command      text not null check (command in ('ring', 'lock', 'unlock')),
  status       text not null default 'pending' check (status in ('pending', 'delivered', 'done', 'failed')),
  created_at   timestamptz not null default now(),
  delivered_at timestamptz,
  completed_at timestamptz
);
create index device_commands_device_status on public.device_commands (device_id, status);

-- ---------------------------------------------------------------------------
-- Row-level security: owner only. Device writes go through device_checkin().
-- ---------------------------------------------------------------------------

alter table public.devices          enable row level security;
alter table public.location_points  enable row level security;
alter table public.device_status    enable row level security;
alter table public.health_snapshots enable row level security;
alter table public.security_events  enable row level security;
alter table public.geofences        enable row level security;
alter table public.geofence_devices enable row level security;
alter table public.notifications    enable row level security;
alter table public.device_commands  enable row level security;

-- devices: created only via register_device(); owner may rename, set lost mode / interval, delete.
create policy "owner reads devices"   on public.devices for select to authenticated using (owner_id = auth.uid());
create policy "owner updates devices" on public.devices for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owner deletes devices" on public.devices for delete to authenticated using (owner_id = auth.uid());
revoke insert, update on public.devices from anon, authenticated;
grant update (name, lost_mode, report_interval_s) on public.devices to authenticated;

-- telemetry: read + delete only.
create policy "owner reads locations"   on public.location_points  for select to authenticated using (owner_id = auth.uid());
create policy "owner deletes locations" on public.location_points  for delete to authenticated using (owner_id = auth.uid());
create policy "owner reads status"      on public.device_status    for select to authenticated using (owner_id = auth.uid());
create policy "owner reads health"      on public.health_snapshots for select to authenticated using (owner_id = auth.uid());
revoke insert, update on public.location_points, public.device_status, public.health_snapshots from anon, authenticated;

-- security events: read + mark resolved.
create policy "owner reads events"   on public.security_events for select to authenticated using (owner_id = auth.uid());
create policy "owner updates events" on public.security_events for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
revoke insert, update on public.security_events from anon, authenticated;
grant update (resolved) on public.security_events to authenticated;

-- notifications: read, mark read, delete.
create policy "owner reads notifications"   on public.notifications for select to authenticated using (owner_id = auth.uid());
create policy "owner updates notifications" on public.notifications for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owner deletes notifications" on public.notifications for delete to authenticated using (owner_id = auth.uid());
revoke insert, update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

-- geofences: full control by owner.
create policy "owner manages geofences" on public.geofences for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owner manages geofence devices" on public.geofence_devices for all to authenticated
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and exists (select 1 from public.devices d where d.id = device_id and d.owner_id = auth.uid())
    and exists (select 1 from public.geofences g where g.id = geofence_id and g.owner_id = auth.uid())
  );

-- commands: owner queues them for their own devices; only the device updates status.
create policy "owner reads commands" on public.device_commands for select to authenticated using (owner_id = auth.uid());
create policy "owner queues commands" on public.device_commands for insert to authenticated
  with check (
    owner_id = auth.uid()
    and status = 'pending'
    and exists (select 1 from public.devices d where d.id = device_id and d.owner_id = auth.uid())
  );
revoke update on public.device_commands from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Helpers (internal)
-- ---------------------------------------------------------------------------

create or replace function public.tp_distance_m(lat1 double precision, lng1 double precision,
                                                lat2 double precision, lng2 double precision)
returns double precision language sql immutable as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

create or replace function public.tp_arr(p jsonb)
returns jsonb language sql immutable as $$
  select case when jsonb_typeof(p) = 'array' then p else '[]'::jsonb end;
$$;

create or replace function public.tp_event(p_device uuid, p_owner uuid, p_type text, p_severity text,
                                           p_title text, p_body text, p_at timestamptz default now())
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into security_events (device_id, owner_id, type, severity, title, description, occurred_at)
  values (p_device, p_owner, p_type, p_severity, p_title, p_body, p_at);
  if p_severity <> 'info' then
    insert into notifications (owner_id, device_id, severity, title, body, created_at)
    values (p_owner, p_device, p_severity, p_title, p_body, p_at);
  end if;
end $$;
revoke all on function public.tp_event(uuid, uuid, text, text, text, text, timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Owner RPCs
-- ---------------------------------------------------------------------------

-- Creates a device and returns its token ONCE (only the hash is kept).
create or replace function public.register_device(p_name text)
returns table (new_device_id uuid, device_token text)
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_token text := encode(gen_random_bytes(32), 'hex');
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  insert into devices (owner_id, name, token_hash)
  values (auth.uid(), trim(p_name), encode(digest(v_token, 'sha256'), 'hex'))
  returning id into v_id;
  return query select v_id, v_token;
end $$;
revoke all on function public.register_device(text) from public, anon;
grant execute on function public.register_device(text) to authenticated;

-- Issues a new token (the old one stops working immediately).
create or replace function public.rotate_device_token(p_device uuid)
returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_token text := encode(gen_random_bytes(32), 'hex');
begin
  update devices set token_hash = encode(digest(v_token, 'sha256'), 'hex')
  where id = p_device and owner_id = auth.uid();
  if not found then
    raise exception 'device not found' using errcode = 'P0002';
  end if;
  return v_token;
end $$;
revoke all on function public.rotate_device_token(uuid) from public, anon;
grant execute on function public.rotate_device_token(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Device check-in (called by the phone with its token + the publishable key)
--
-- payload: {
--   model, android_version, app_version,
--   battery_percent, is_charging, connectivity ('wifi'|'cellular'|'offline'), signal_strength (0-4),
--   sim_fingerprint,
--   locations: [{lat, lng, accuracy_m, speed_kmh, recorded_at}],   -- oldest first, <= 500
--   health: {battery_health, temperature_c, storage_used_gb, storage_total_gb, memory_used_pct, cpu_pct, uptime_hours},
--   events: [{type, severity, title, description, occurred_at}],    -- <= 50
--   acks:   [{id, status: 'done'|'failed'}]
-- }
-- returns { ok, device_id, name, lost_mode, interval_s, commands: [{id, command}] }
-- ---------------------------------------------------------------------------

create or replace function public.device_checkin(p_token text, p_payload jsonb)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  d          devices%rowtype;
  v_now      timestamptz := now();
  v_item     jsonb;
  v_batt     integer := nullif(p_payload->>'battery_percent', '')::integer;
  v_charging boolean := nullif(p_payload->>'is_charging', '')::boolean;
  v_conn     text := case when p_payload->>'connectivity' in ('wifi', 'cellular', 'offline')
                          then p_payload->>'connectivity' end;
  v_signal   integer := nullif(p_payload->>'signal_strength', '')::integer;
  v_sim      text := nullif(p_payload->>'sim_fingerprint', '');
  v_has_loc  boolean := false;
  v_last     record;
  g          record;
  v_inside   boolean;
  v_cmds     jsonb;
begin
  if p_token is null or length(p_token) < 32 then
    raise exception 'invalid device token' using errcode = '28000';
  end if;
  select * into d from devices
  where token_hash = encode(digest(p_token, 'sha256'), 'hex')
  for update;
  if not found then
    raise exception 'invalid device token' using errcode = '28000';
  end if;

  -- Locations (queued offline points arrive together, oldest first).
  for v_item in
    select value from jsonb_array_elements(tp_arr(p_payload->'locations')) limit 500
  loop
    if (v_item->>'lat')::double precision between -90 and 90
       and (v_item->>'lng')::double precision between -180 and 180 then
      insert into location_points (device_id, owner_id, lat, lng, accuracy_m, speed_kmh, recorded_at)
      values (d.id, d.owner_id,
              (v_item->>'lat')::double precision, (v_item->>'lng')::double precision,
              nullif(v_item->>'accuracy_m', '')::real,
              coalesce(nullif(v_item->>'speed_kmh', '')::real, 0),
              least(coalesce(nullif(v_item->>'recorded_at', '')::timestamptz, v_now), v_now));
      v_has_loc := true;
    end if;
  end loop;

  insert into device_status (device_id, owner_id, battery_percent, is_charging, connectivity, signal_strength, reported_at)
  values (d.id, d.owner_id, v_batt, v_charging, v_conn, v_signal, v_now);

  if jsonb_typeof(p_payload->'health') = 'object' then
    insert into health_snapshots (device_id, owner_id, battery_health, temperature_c, storage_used_gb,
                                  storage_total_gb, memory_used_pct, cpu_pct, uptime_hours, recorded_at)
    values (d.id, d.owner_id,
            case when p_payload->'health'->>'battery_health' in ('good', 'fair', 'poor')
                 then p_payload->'health'->>'battery_health' end,
            nullif(p_payload->'health'->>'temperature_c', '')::real,
            nullif(p_payload->'health'->>'storage_used_gb', '')::real,
            nullif(p_payload->'health'->>'storage_total_gb', '')::real,
            nullif(p_payload->'health'->>'memory_used_pct', '')::real,
            nullif(p_payload->'health'->>'cpu_pct', '')::real,
            nullif(p_payload->'health'->>'uptime_hours', '')::real,
            v_now);
  end if;

  -- SIM swapped or removed: strongest theft signal.
  if v_sim is not null and d.sim_fingerprint is not null and v_sim <> d.sim_fingerprint then
    perform tp_event(d.id, d.owner_id, 'sim_change', 'critical', 'SIM card changed',
                     format('%s: SIM changed from "%s" to "%s".', d.name, d.sim_fingerprint, v_sim));
  end if;

  -- Battery dropped below 20 %.
  if v_batt is not null and v_batt < 20 and coalesce(d.battery_percent, 100) >= 20
     and not coalesce(v_charging, false) then
    insert into notifications (owner_id, device_id, severity, title, body)
    values (d.owner_id, d.id, 'warning', 'Low battery',
            format('%s is at %s%% and not charging.', d.name, v_batt));
  end if;

  -- Events reported by the phone.
  for v_item in
    select value from jsonb_array_elements(tp_arr(p_payload->'events')) limit 50
  loop
    if v_item->>'type' in ('failed_unlock', 'app_install', 'tamper', 'remote_lock', 'ring', 'boot', 'lock_escape')
       and v_item->>'severity' in ('info', 'warning', 'critical') then
      perform tp_event(d.id, d.owner_id, v_item->>'type', v_item->>'severity',
                       left(coalesce(v_item->>'title', v_item->>'type'), 120),
                       left(coalesce(v_item->>'description', ''), 500),
                       least(coalesce(nullif(v_item->>'occurred_at', '')::timestamptz, v_now), v_now));
    end if;
  end loop;

  -- Geofences, evaluated on the newest location.
  if v_has_loc then
    select lat, lng into v_last from location_points
    where device_id = d.id order by recorded_at desc limit 1;
    for g in
      select gf.id, gf.name, gf.lat, gf.lng, gf.radius_m, gf.alert_on_enter, gf.alert_on_exit, gd.inside
      from geofence_devices gd join geofences gf on gf.id = gd.geofence_id
      where gd.device_id = d.id and gf.active
    loop
      v_inside := tp_distance_m(v_last.lat, v_last.lng, g.lat, g.lng) <= g.radius_m;
      if g.inside is not null and g.inside <> v_inside then
        if v_inside and g.alert_on_enter then
          perform tp_event(d.id, d.owner_id, 'geofence_enter', 'warning',
                           format('Entered "%s"', g.name), format('%s entered %s.', d.name, g.name));
        elsif not v_inside and g.alert_on_exit then
          perform tp_event(d.id, d.owner_id, 'geofence_exit', 'warning',
                           format('Left "%s"', g.name), format('%s left %s.', d.name, g.name));
        end if;
      end if;
      update geofence_devices set inside = v_inside where geofence_id = g.id and device_id = d.id;
    end loop;
  end if;

  -- Command acknowledgements.
  for v_item in
    select value from jsonb_array_elements(tp_arr(p_payload->'acks')) limit 50
  loop
    update device_commands
    set status = case when v_item->>'status' = 'failed' then 'failed' else 'done' end,
        completed_at = v_now
    where id = (v_item->>'id')::uuid and device_id = d.id;
  end loop;

  update devices set
    model           = coalesce(nullif(p_payload->>'model', ''), model),
    android_version = coalesce(nullif(p_payload->>'android_version', ''), android_version),
    app_version     = coalesce(nullif(p_payload->>'app_version', ''), app_version),
    battery_percent = coalesce(v_batt, battery_percent),
    is_charging     = coalesce(v_charging, is_charging),
    connectivity    = coalesce(v_conn, connectivity),
    signal_strength = coalesce(v_signal, signal_strength),
    sim_fingerprint = coalesce(v_sim, sim_fingerprint),
    last_sync_at    = v_now
  where id = d.id;

  -- Hand over pending commands (ignore ones older than a day).
  with c as (
    update device_commands set status = 'delivered', delivered_at = v_now
    where device_id = d.id and status = 'pending' and created_at > v_now - interval '1 day'
    returning id, command
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'command', command)), '[]'::jsonb)
  into v_cmds from c;

  -- 30-day retention, done opportunistically.
  if random() < 0.02 then
    delete from location_points where device_id = d.id and recorded_at < v_now - interval '30 days';
    delete from device_status   where device_id = d.id and reported_at < v_now - interval '30 days';
    delete from health_snapshots where device_id = d.id and recorded_at < v_now - interval '30 days';
  end if;

  return jsonb_build_object(
    'ok', true,
    'device_id', d.id,
    'name', d.name,
    'lost_mode', d.lost_mode,
    'interval_s', case when d.lost_mode then 60 else d.report_interval_s end,
    'commands', v_cmds
  );
end $$;
revoke all on function public.device_checkin(text, jsonb) from public;
grant execute on function public.device_checkin(text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Table privileges for the signed-in owner, stated explicitly so they do not depend on database
-- defaults. They match the policies above; row-level security still limits every row to its owner.
-- ---------------------------------------------------------------------------
grant select, delete on public.devices to authenticated;
grant select, delete on public.location_points to authenticated;
grant select on public.device_status to authenticated;
grant select on public.health_snapshots to authenticated;
grant select on public.security_events to authenticated;
grant select, delete on public.notifications to authenticated;
grant select, insert, update, delete on public.geofences to authenticated;
grant select, insert, update, delete on public.geofence_devices to authenticated;
grant select, insert on public.device_commands to authenticated;
-- =============================================================================
-- v2 additions — subscription tiers + activity monitoring (Advanced tier)
-- Apply together with the rest. Monitoring tables are owner-read; device rows
-- are written by an extended device_checkin() in a later migration (the phone
-- does not report this data yet), following the same token model as above.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Subscription plan, one row per owner (owner-managed; billing wired later)
-- ---------------------------------------------------------------------------
create table public.owner_plans (
  owner_id      uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  plan          text not null default 'free_trial' check (plan in ('free_trial', 'standard', 'advanced')),
  trial_ends_at timestamptz,
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Installed apps reported per device
-- ---------------------------------------------------------------------------
create table public.device_apps (
  id           uuid primary key default gen_random_uuid(),
  device_id    uuid not null references public.devices(id) on delete cascade,
  owner_id     uuid not null references auth.users(id) on delete cascade,
  package_name text not null,
  label        text not null default '',
  system       boolean not null default false,
  version      text,
  installed_at timestamptz,
  captured_at  timestamptz not null default now(),
  unique (device_id, package_name)
);
create index device_apps_device on public.device_apps (device_id, label);

-- ---------------------------------------------------------------------------
-- Per-app mobile/Wi-Fi data usage, by reporting period
-- ---------------------------------------------------------------------------
create table public.device_data_usage (
  id           uuid primary key default gen_random_uuid(),
  device_id    uuid not null references public.devices(id) on delete cascade,
  owner_id     uuid not null references auth.users(id) on delete cascade,
  package_name text not null,
  label        text not null default '',
  rx_bytes     bigint not null default 0,
  tx_bytes     bigint not null default 0,
  period_start timestamptz not null,
  period_end   timestamptz not null,
  captured_at  timestamptz not null default now()
);
create index device_data_usage_device_time on public.device_data_usage (device_id, captured_at desc);

-- ---------------------------------------------------------------------------
-- Websites / screen-time activity
-- ---------------------------------------------------------------------------
create table public.device_web_activity (
  id          uuid primary key default gen_random_uuid(),
  device_id   uuid not null references public.devices(id) on delete cascade,
  owner_id    uuid not null references auth.users(id) on delete cascade,
  host        text not null,
  title       text,
  category    text,
  visits      integer not null default 1,
  seconds     integer not null default 0,
  occurred_at timestamptz not null default now()
);
create index device_web_activity_device_time on public.device_web_activity (device_id, occurred_at desc);

-- ---------------------------------------------------------------------------
-- RLS: owner-only, same model as the rest of the schema
-- ---------------------------------------------------------------------------
alter table public.owner_plans         enable row level security;
alter table public.device_apps         enable row level security;
alter table public.device_data_usage   enable row level security;
alter table public.device_web_activity enable row level security;

create policy "owner manages plan" on public.owner_plans for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
grant select, insert, update on public.owner_plans to authenticated;

create policy "owner reads apps"  on public.device_apps         for select to authenticated using (owner_id = auth.uid());
create policy "owner reads usage" on public.device_data_usage   for select to authenticated using (owner_id = auth.uid());
create policy "owner reads web"   on public.device_web_activity for select to authenticated using (owner_id = auth.uid());

-- Read privileges for the signed-in owner on the monitoring tables (match the policies above; nothing to anon).
grant select on public.device_apps to authenticated;
grant select on public.device_data_usage to authenticated;
grant select on public.device_web_activity to authenticated;
