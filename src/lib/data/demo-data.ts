// DEMO DATA ONLY. Every coordinate below is fictional and synthetic — not real GPS readings.
// Times are computed relative to "now" when requested, so nothing runs at module scope.
import type {
  ActivityItem, AppNotification, Device, Geofence, HealthSnapshot, LocationPoint, SecurityEvent,
} from "./types";

const OWNER = "demo-owner";
const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

// Fictional city grid centred on an arbitrary point.
const BASE = { lat: 51.5, lng: -0.12 };

function track(deviceId: string, n: number, seed: number): LocationPoint[] {
  const labels = ["Demo Home", "Demo Office", "Demo Café", "Demo Park", "Demo Station", "Demo Market"];
  return Array.from({ length: n }, (_, i) => ({
    id: `${deviceId}-p${i}`,
    deviceId,
    lat: BASE.lat + Math.sin((i + seed) / 3) * 0.012 + seed * 0.004,
    lng: BASE.lng + Math.cos((i + seed) / 4) * 0.018 - seed * 0.003,
    accuracyM: 4 + ((i * 7 + seed) % 18),
    speedKmh: (i * 13 + seed * 5) % 42,
    recordedAt: ago(i * 18 + 2),
    label: labels[(i + seed) % labels.length] ?? "Demo point",
    isDemo: true,
  }));
}

export function demoHistory(deviceId: string): LocationPoint[] {
  const seed = deviceId === "dev-1" ? 1 : deviceId === "dev-2" ? 2 : 3;
  return track(deviceId, 24, seed);
}

export function demoDevices(): Device[] {
  const mk = (
    id: string, name: string, model: string, status: Device["status"], battery: number,
    connectivity: Device["connectivity"], syncMin: number, charging = false,
  ): Device => ({
    id, ownerId: OWNER, name, model, androidVersion: id === "dev-3" ? "13" : "14",
    appVersion: "1.4.2", status, batteryPercent: battery, isCharging: charging, connectivity,
    signalStrength: connectivity === "offline" ? 0 : connectivity === "wifi" ? 4 : 3,
    lastSyncAt: ago(syncMin), lastLocation: demoHistory(id)[0] ?? null, isDemo: true,
  });
  return [
    mk("dev-1", "Pixel 8 Pro", "Google Pixel 8 Pro", "online", 78, "wifi", 1, true),
    mk("dev-2", "Galaxy S23", "Samsung Galaxy S23", "idle", 41, "cellular", 14),
    mk("dev-3", "Backup Phone", "Motorola Edge 40", "offline", 12, "offline", 312),
  ];
}

export function demoHealth(deviceId: string): HealthSnapshot {
  const d = demoDevices().find((x) => x.id === deviceId);
  const b = d?.batteryPercent ?? 50;
  return {
    deviceId,
    batteryPercent: b,
    batteryHealth: b > 60 ? "good" : b > 25 ? "fair" : "poor",
    temperatureC: 31 + (b % 7),
    storageUsedGb: 74 + (b % 30),
    storageTotalGb: 128,
    memoryUsedPct: 48 + (b % 25),
    cpuPct: 12 + (b % 20),
    uptimeHours: 52 + b,
    batteryHistory: Array.from({ length: 24 }, (_, i) => ({
      time: `${String(i).padStart(2, "0")}:00`,
      value: Math.max(5, Math.min(100, Math.round(b + 30 * Math.sin(i / 4) - i))),
    })),
  };
}

export function demoSecurityEvents(): SecurityEvent[] {
  return [
    { id: "s1", deviceId: "dev-2", type: "failed_unlock", severity: "warning", title: "3 failed unlock attempts", description: "Incorrect PIN entered three times in a row.", occurredAt: ago(38), resolved: false },
    { id: "s2", deviceId: "dev-3", type: "sim_change", severity: "critical", title: "SIM card removed", description: "The SIM card was removed while the device was locked.", occurredAt: ago(320), resolved: false },
    { id: "s3", deviceId: "dev-1", type: "app_install", severity: "info", title: "New app installed", description: "An app was installed from the Play Store.", occurredAt: ago(640), resolved: true },
    { id: "s4", deviceId: "dev-2", type: "geofence_exit", severity: "warning", title: "Left “Demo Office” zone", description: "Device exited a monitored geofence.", occurredAt: ago(95), resolved: true },
    { id: "s5", deviceId: "dev-1", type: "remote_lock", severity: "info", title: "Remote lock test", description: "Remote lock command acknowledged.", occurredAt: ago(1440), resolved: true },
  ];
}

export function demoGeofences(): Geofence[] {
  return [
    { id: "g1", ownerId: OWNER, name: "Demo Home", lat: BASE.lat + 0.004, lng: BASE.lng, radiusM: 150, alertOnEnter: true, alertOnExit: true, active: true, deviceIds: ["dev-1", "dev-2"] },
    { id: "g2", ownerId: OWNER, name: "Demo Office", lat: BASE.lat - 0.006, lng: BASE.lng + 0.01, radiusM: 250, alertOnEnter: false, alertOnExit: true, active: true, deviceIds: ["dev-2"] },
    { id: "g3", ownerId: OWNER, name: "Demo School", lat: BASE.lat + 0.01, lng: BASE.lng - 0.012, radiusM: 300, alertOnEnter: true, alertOnExit: false, active: false, deviceIds: [] },
  ];
}

export function demoNotifications(): AppNotification[] {
  return [
    { id: "n1", deviceId: "dev-3", severity: "critical", title: "Backup Phone went offline", body: "No sync for over 5 hours. Battery was at 12%.", createdAt: ago(300), read: false },
    { id: "n2", deviceId: "dev-2", severity: "warning", title: "Failed unlock attempts", body: "3 incorrect PIN attempts on Galaxy S23.", createdAt: ago(38), read: false },
    { id: "n3", deviceId: "dev-1", severity: "info", title: "Charging started", body: "Pixel 8 Pro connected to power.", createdAt: ago(55), read: true },
    { id: "n4", deviceId: "dev-2", severity: "warning", title: "Geofence exit", body: "Galaxy S23 left Demo Office.", createdAt: ago(95), read: true },
    { id: "n5", deviceId: null, severity: "info", title: "Weekly report ready", body: "Your weekly activity summary is available.", createdAt: ago(1500), read: true },
  ];
}

export function demoActivity(): ActivityItem[] {
  return [
    { id: "a1", deviceId: "dev-1", kind: "sync", message: "Pixel 8 Pro synced location", at: ago(1) },
    { id: "a2", deviceId: "dev-2", kind: "security", message: "Galaxy S23: 3 failed unlock attempts", at: ago(38) },
    { id: "a3", deviceId: "dev-1", kind: "battery", message: "Pixel 8 Pro started charging", at: ago(55) },
    { id: "a4", deviceId: "dev-2", kind: "geofence", message: "Galaxy S23 left Demo Office", at: ago(95) },
    { id: "a5", deviceId: "dev-3", kind: "battery", message: "Backup Phone battery low (12%)", at: ago(310) },
    { id: "a6", deviceId: "dev-3", kind: "location", message: "Backup Phone last location received", at: ago(312) },
  ];
}
