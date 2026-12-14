// Lovable Cloud (Supabase) adapter. Tables and RPCs: docs/trackpoint-schema.sql.
// Uses only the publishable key; RLS (owner_id = auth.uid()) scopes every read.
import { deviceStatusFor } from "@/lib/config";
import { requireSupabase } from "@/lib/supabase";
import type { TrackPointDataSource } from "./source";
import type {
  ActivityItem,
  AppNotification,
  ConnectivityType,
  DataUsageEntry,
  Device,
  DeviceCommand,
  Geofence,
  HealthSnapshot,
  InstalledApp,
  LocationPoint,
  SecurityEvent,
  WebActivityEntry,
} from "./types";
import { TRIAL_DAYS, type OwnerPlan } from "@/lib/plan";

/* eslint-disable @typescript-eslint/no-explicit-any -- untyped rows from PostgREST, mapped below */

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

const num = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

function mapPoint(r: any): LocationPoint {
  return {
    id: r.id,
    deviceId: r.device_id,
    lat: r.lat,
    lng: r.lng,
    accuracyM: r.accuracy_m === null ? null : Math.round(r.accuracy_m),
    speedKmh: Math.round(Number(r.speed_kmh ?? 0)),
    recordedAt: r.recorded_at,
    label: r.label ?? `${Number(r.lat).toFixed(4)}, ${Number(r.lng).toFixed(4)}`,
  };
}

async function latestPoints(deviceIds: string[]): Promise<Map<string, LocationPoint>> {
  const sb = requireSupabase();
  const out = new Map<string, LocationPoint>();
  await Promise.all(
    deviceIds.map(async (id) => {
      const rows = check(
        await sb
          .from("location_points")
          .select("*")
          .eq("device_id", id)
          .order("recorded_at", { ascending: false })
          .limit(1),
      ) as any[];
      if (rows[0]) out.set(id, mapPoint(rows[0]));
    }),
  );
  return out;
}

export const cloudSource: TrackPointDataSource = {
  kind: "cloud",

  async listDevices() {
    const sb = requireSupabase();
    const rows = check(
      await sb
        .from("devices")
        .select(
          "id, owner_id, name, model, android_version, app_version, lost_mode, report_interval_s, battery_percent, is_charging, connectivity, signal_strength, last_sync_at, created_at",
        )
        .order("created_at"),
    ) as any[];
    const last = await latestPoints(rows.map((r) => r.id));
    return rows.map((r): Device => ({
      id: r.id,
      ownerId: r.owner_id,
      name: r.name,
      model: r.model || "Unknown model",
      androidVersion: r.android_version || "—",
      appVersion: r.app_version || "—",
      status: deviceStatusFor(r.last_sync_at, r.report_interval_s, r.lost_mode),
      batteryPercent: num(r.battery_percent),
      isCharging: Boolean(r.is_charging),
      connectivity: (r.connectivity as ConnectivityType | null) ?? null,
      signalStrength: num(r.signal_strength),
      lastSyncAt: r.last_sync_at,
      lastLocation: last.get(r.id) ?? null,
      lostMode: r.lost_mode,
      reportIntervalS: r.report_interval_s,
      createdAt: r.created_at,
    }));
  },

  async getHistory(deviceId, opts = {}) {
    if (!deviceId) return [];
    const sb = requireSupabase();
    const since = new Date(Date.now() - (opts.sinceHours ?? 24) * 3600_000).toISOString();
    const rows = check(
      await sb
        .from("location_points")
        .select("*")
        .eq("device_id", deviceId)
        .gte("recorded_at", since)
        .order("recorded_at", { ascending: false })
        .limit(opts.limit ?? 500),
    ) as any[];
    return rows.map(mapPoint);
  },

  async getHealth(deviceId) {
    if (!deviceId) return null;
    const sb = requireSupabase();
    const since = new Date(Date.now() - 24 * 3600_000).toISOString();
    const [snap, statuses, dev] = await Promise.all([
      sb
        .from("health_snapshots")
        .select("*")
        .eq("device_id", deviceId)
        .order("recorded_at", { ascending: false })
        .limit(1),
      sb
        .from("device_status")
        .select("battery_percent, reported_at")
        .eq("device_id", deviceId)
        .gte("reported_at", since)
        .order("reported_at")
        .limit(1000),
      sb.from("devices").select("battery_percent").eq("id", deviceId).maybeSingle(),
    ]);
    const h = (check(snap) as any[])[0];
    const st = check(statuses) as any[];
    const d = check(dev) as any;
    if (!h && st.length === 0) return null;
    return {
      deviceId,
      batteryPercent: num(d?.battery_percent),
      batteryHealth: h?.battery_health ?? null,
      temperatureC: h ? num(h.temperature_c) : null,
      storageUsedGb: h ? num(h.storage_used_gb) : null,
      storageTotalGb: h ? num(h.storage_total_gb) : null,
      memoryUsedPct: h ? num(h.memory_used_pct) : null,
      cpuPct: h ? num(h.cpu_pct) : null,
      uptimeHours: h ? num(h.uptime_hours) : null,
      recordedAt: h?.recorded_at ?? null,
      batteryHistory: st
        .filter((s) => s.battery_percent !== null)
        .map((s) => ({
          time: new Date(s.reported_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          value: s.battery_percent as number,
        })),
    } satisfies HealthSnapshot;
  },

  async listSecurityEvents() {
    const sb = requireSupabase();
    const rows = check(
      await sb
        .from("security_events")
        .select("*")
        .order("occurred_at", { ascending: false })
        .limit(200),
    ) as any[];
    return rows.map((r): SecurityEvent => ({
      id: r.id,
      deviceId: r.device_id,
      type: r.type,
      severity: r.severity,
      title: r.title,
      description: r.description,
      occurredAt: r.occurred_at,
      resolved: r.resolved,
    }));
  },

  async listGeofences() {
    const sb = requireSupabase();
    const [zones, links] = await Promise.all([
      sb.from("geofences").select("*").order("created_at"),
      sb.from("geofence_devices").select("geofence_id, device_id"),
    ]);
    const l = check(links) as any[];
    return (check(zones) as any[]).map((r): Geofence => ({
      id: r.id,
      ownerId: r.owner_id,
      name: r.name,
      lat: r.lat,
      lng: r.lng,
      radiusM: r.radius_m,
      alertOnEnter: r.alert_on_enter,
      alertOnExit: r.alert_on_exit,
      active: r.active,
      deviceIds: l.filter((x) => x.geofence_id === r.id).map((x) => x.device_id),
    }));
  },

  async listNotifications() {
    const sb = requireSupabase();
    const rows = check(
      await sb
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
    ) as any[];
    return rows.map((r): AppNotification => ({
      id: r.id,
      deviceId: r.device_id,
      severity: r.severity,
      title: r.title,
      body: r.body,
      createdAt: r.created_at,
      read: r.read_at !== null,
    }));
  },

  async listActivity() {
    const [devices, events, notes] = await Promise.all([
      cloudSource.listDevices(),
      cloudSource.listSecurityEvents(),
      cloudSource.listNotifications(),
    ]);
    const items: ActivityItem[] = [];
    for (const d of devices) {
      if (d.lastSyncAt)
        items.push({
          id: `sync-${d.id}`,
          deviceId: d.id,
          kind: "sync",
          message: `${d.name} checked in`,
          at: d.lastSyncAt,
        });
      if (d.lastLocation)
        items.push({
          id: `loc-${d.id}`,
          deviceId: d.id,
          kind: "location",
          message: `${d.name} reported a location (± ${d.lastLocation.accuracyM ?? "?"} m)`,
          at: d.lastLocation.recordedAt,
        });
    }
    const name = (id: string) => devices.find((d) => d.id === id)?.name ?? "Device";
    for (const e of events.slice(0, 20)) {
      items.push({
        id: `ev-${e.id}`,
        deviceId: e.deviceId,
        kind: e.type.startsWith("geofence") ? "geofence" : "security",
        message: `${name(e.deviceId)}: ${e.title}`,
        at: e.occurredAt,
      });
    }
    for (const n of notes.filter((x) => x.title === "Low battery").slice(0, 5)) {
      items.push({
        id: `bat-${n.id}`,
        deviceId: n.deviceId ?? "",
        kind: "battery",
        message: n.body,
        at: n.createdAt,
      });
    }
    return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 15);
  },

  async listCommands(deviceId) {
    if (!deviceId) return [];
    const sb = requireSupabase();
    const rows = check(
      await sb
        .from("device_commands")
        .select("*")
        .eq("device_id", deviceId)
        .order("created_at", { ascending: false })
        .limit(10),
    ) as any[];
    return rows.map((r): DeviceCommand => ({
      id: r.id,
      deviceId: r.device_id,
      command: r.command,
      status: r.status,
      createdAt: r.created_at,
      completedAt: r.completed_at,
    }));
  },

  async registerDevice(name) {
    const sb = requireSupabase();
    const rows = check(await sb.rpc("register_device", { p_name: name })) as any[];
    const row = rows[0];
    if (!row) throw new Error("Device was not created.");
    return { deviceId: row.new_device_id, token: row.device_token };
  },

  async rotateDeviceToken(deviceId) {
    const sb = requireSupabase();
    return check(await sb.rpc("rotate_device_token", { p_device: deviceId })) as string;
  },

  async updateDevice(deviceId, patch) {
    const sb = requireSupabase();
    const row: Record<string, unknown> = {};
    if (patch.name !== undefined) row["name"] = patch.name;
    if (patch.lostMode !== undefined) row["lost_mode"] = patch.lostMode;
    if (patch.reportIntervalS !== undefined) row["report_interval_s"] = patch.reportIntervalS;
    check(await sb.from("devices").update(row).eq("id", deviceId));
  },

  async deleteDevice(deviceId) {
    const sb = requireSupabase();
    check(await sb.from("devices").delete().eq("id", deviceId));
  },

  async sendCommand(deviceId, command) {
    const sb = requireSupabase();
    const { data } = await sb.auth.getUser();
    check(
      await sb
        .from("device_commands")
        .insert({ device_id: deviceId, command, owner_id: data.user?.id }),
    );
  },

  async createGeofence(input) {
    const sb = requireSupabase();
    const created = check(
      await sb
        .from("geofences")
        .insert({
          name: input.name,
          lat: input.lat,
          lng: input.lng,
          radius_m: Math.round(input.radiusM),
          alert_on_enter: input.alertOnEnter,
          alert_on_exit: input.alertOnExit,
        })
        .select("id")
        .single(),
    ) as any;
    if (input.deviceIds.length) {
      check(
        await sb
          .from("geofence_devices")
          .insert(input.deviceIds.map((device_id) => ({ geofence_id: created.id, device_id }))),
      );
    }
  },

  async setGeofenceActive(id, active) {
    const sb = requireSupabase();
    check(await sb.from("geofences").update({ active }).eq("id", id));
  },

  async deleteGeofence(id) {
    const sb = requireSupabase();
    check(await sb.from("geofences").delete().eq("id", id));
  },

  async markNotificationsRead(ids) {
    if (!ids.length) return;
    const sb = requireSupabase();
    check(
      await sb.from("notifications").update({ read_at: new Date().toISOString() }).in("id", ids),
    );
  },

  async resolveSecurityEvent(id) {
    const sb = requireSupabase();
    check(await sb.from("security_events").update({ resolved: true }).eq("id", id));
  },

  // --- subscription / tiers ------------------------------------------------

  async getPlan() {
    const sb = requireSupabase();
    const row = check(
      await sb.from("owner_plans").select("plan, trial_ends_at, updated_at").maybeSingle(),
    ) as any;
    if (!row) return { plan: "free_trial", trialEndsAt: null, updatedAt: null } satisfies OwnerPlan;
    return {
      plan: row.plan,
      trialEndsAt: row.trial_ends_at,
      updatedAt: row.updated_at,
    } satisfies OwnerPlan;
  },

  async setPlan(plan) {
    const sb = requireSupabase();
    const { data } = await sb.auth.getUser();
    const uid = data.user?.id;
    if (!uid) throw new Error("Not signed in.");
    const patch: Record<string, unknown> = {
      owner_id: uid,
      plan,
      updated_at: new Date().toISOString(),
    };
    // Picking the free plan (re)starts the trial window.
    if (plan === "free_trial") {
      patch["trial_ends_at"] = new Date(Date.now() + TRIAL_DAYS * 86_400_000).toISOString();
    }
    check(await sb.from("owner_plans").upsert(patch, { onConflict: "owner_id" }));
  },

  // --- monitoring (Advanced tier) ------------------------------------------

  async listApps(deviceId) {
    if (!deviceId) return [];
    const sb = requireSupabase();
    const rows = check(
      await sb.from("device_apps").select("*").eq("device_id", deviceId).order("label"),
    ) as any[];
    return rows.map((r): InstalledApp => ({
      id: r.id,
      deviceId: r.device_id,
      packageName: r.package_name,
      label: r.label || r.package_name,
      system: Boolean(r.system),
      version: r.version ?? null,
      installedAt: r.installed_at ?? null,
      capturedAt: r.captured_at,
    }));
  },

  async listDataUsage(deviceId) {
    if (!deviceId) return [];
    const sb = requireSupabase();
    const rows = check(
      await sb
        .from("device_data_usage")
        .select("*")
        .eq("device_id", deviceId)
        .order("captured_at", { ascending: false })
        .limit(500),
    ) as any[];
    return rows.map((r): DataUsageEntry => ({
      id: r.id,
      deviceId: r.device_id,
      packageName: r.package_name,
      label: r.label || r.package_name,
      rxBytes: Number(r.rx_bytes ?? 0),
      txBytes: Number(r.tx_bytes ?? 0),
      periodStart: r.period_start,
      periodEnd: r.period_end,
    }));
  },

  async listWebActivity(deviceId) {
    if (!deviceId) return [];
    const sb = requireSupabase();
    const rows = check(
      await sb
        .from("device_web_activity")
        .select("*")
        .eq("device_id", deviceId)
        .order("occurred_at", { ascending: false })
        .limit(500),
    ) as any[];
    return rows.map((r): WebActivityEntry => ({
      id: r.id,
      deviceId: r.device_id,
      host: r.host,
      title: r.title ?? null,
      category: r.category ?? null,
      visits: Number(r.visits ?? 0),
      seconds: Number(r.seconds ?? 0),
      occurredAt: r.occurred_at,
    }));
  },
};
