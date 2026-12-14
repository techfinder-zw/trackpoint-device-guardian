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
