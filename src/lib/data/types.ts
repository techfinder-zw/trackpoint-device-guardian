// Domain model for TrackPoint. Mirrors the database in docs/trackpoint-schema.sql:
// one owner -> many devices -> many location points / health snapshots / security events.
// Values a device hasn't reported yet are null, never invented.

export type ConnectivityType = "wifi" | "cellular" | "offline";
export type DeviceStatus = "online" | "idle" | "offline";

export interface Device {
  id: string;
  ownerId: string;
  name: string;
  model: string;
  androidVersion: string;
  appVersion: string;
  status: DeviceStatus;
  batteryPercent: number | null;
  isCharging: boolean;
  connectivity: ConnectivityType | null;
  signalStrength: number | null; // 0-4 bars
  lastSyncAt: string | null; // ISO
  lastLocation: LocationPoint | null;
  lostMode: boolean;
  reportIntervalS: number;
  createdAt: string;
}

export interface LocationPoint {
  id: string;
  deviceId: string;
  lat: number;
  lng: number;
  accuracyM: number | null;
  speedKmh: number;
  recordedAt: string;
  label: string;
}

export interface HealthSnapshot {
  deviceId: string;
  batteryPercent: number | null;
  batteryHealth: "good" | "fair" | "poor" | null;
  temperatureC: number | null;
  storageUsedGb: number | null;
  storageTotalGb: number | null;
  memoryUsedPct: number | null;
  cpuPct: number | null;
  uptimeHours: number | null;
  recordedAt: string | null;
  batteryHistory: { time: string; value: number }[];
}

export type Severity = "info" | "warning" | "critical";

export type SecurityEventType =
  | "sim_change"
  | "failed_unlock"
  | "app_install"
  | "geofence_exit"
  | "geofence_enter"
  | "tamper"
  | "remote_lock"
  | "ring"
  | "boot"
  | "lock_escape";

export interface SecurityEvent {
  id: string;
  deviceId: string;
  type: SecurityEventType;
  severity: Severity;
  title: string;
  description: string;
  occurredAt: string;
  resolved: boolean;
}

export interface Geofence {
  id: string;
  ownerId: string;
  name: string;
  lat: number;
  lng: number;
  radiusM: number;
  alertOnEnter: boolean;
  alertOnExit: boolean;
  active: boolean;
  deviceIds: string[];
}

export interface AppNotification {
  id: string;
  deviceId: string | null;
  severity: Severity;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface ActivityItem {
  id: string;
  deviceId: string;
  kind: "location" | "battery" | "security" | "sync" | "geofence";
  message: string;
  at: string;
}

export type CommandType = "ring" | "lock" | "unlock";

export interface DeviceCommand {
  id: string;
  deviceId: string;
  command: CommandType;
  status: "pending" | "delivered" | "done" | "failed";
  createdAt: string;
  completedAt: string | null;
}

export interface GeofenceInput {
  name: string;
  lat: number;
  lng: number;
  radiusM: number;
  alertOnEnter: boolean;
  alertOnExit: boolean;
  deviceIds: string[];
}

// --- Activity & monitoring (Advanced tier) --------------------------------
// Reported by the device for devices the owner owns or manages. Empty until
// the Android app's monitoring collection ships; pages show "no data yet".

export interface InstalledApp {
  id: string;
  deviceId: string;
  packageName: string;
  label: string;
  system: boolean;
  version: string | null;
  installedAt: string | null;
  capturedAt: string;
}

export interface DataUsageEntry {
  id: string;
  deviceId: string;
  packageName: string;
  label: string;
  rxBytes: number; // received (download)
  txBytes: number; // transmitted (upload)
  periodStart: string;
  periodEnd: string;
}

export interface WebActivityEntry {
  id: string;
  deviceId: string;
  host: string;
  title: string | null;
  category: string | null;
  visits: number;
  seconds: number; // foreground time on the site
  occurredAt: string;
}
