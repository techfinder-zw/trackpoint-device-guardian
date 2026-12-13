-- Table privileges for the signed-in owner. Lovable Cloud grants none by default, and RLS alone
-- does not open a table. These match the policies above exactly; nothing is granted to anon.
grant select, delete on public.devices to authenticated;
grant select, delete on public.location_points to authenticated;
grant select on public.device_status to authenticated;
grant select on public.health_snapshots to authenticated;
grant select on public.security_events to authenticated;
grant select, delete on public.notifications to authenticated;
grant select, insert, update, delete on public.geofences to authenticated;
grant select, insert, update, delete on public.geofence_devices to authenticated;
grant select, insert on public.device_commands to authenticated;