// Domain model for TrackPoint. Mirrors the intended database shape (see docs/supabase-architecture.md):
// one owner -> many devices -> many location points / health snapshots / security events.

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
  batteryPercent: number;
  isCharging: boolean;
  connectivity: ConnectivityType;
  signalStrength: number; // 0-4 bars
  lastSyncAt: string; // ISO
  lastLocation: LocationPoint | null;
  isDemo: boolean;
}

export interface LocationPoint {
  id: string;
  deviceId: string;
  lat: number;
  lng: number;
  accuracyM: number;
  speedKmh: number;
  recordedAt: string;
  label: string;
  isDemo: boolean;
}

export interface HealthSnapshot {
  deviceId: string;
  batteryPercent: number;
  batteryHealth: "good" | "fair" | "poor";
  temperatureC: number;
  storageUsedGb: number;
  storageTotalGb: number;
  memoryUsedPct: number;
  cpuPct: number;
  uptimeHours: number;
  batteryHistory: { time: string; value: number }[];
}

export type Severity = "info" | "warning" | "critical";

export interface SecurityEvent {
  id: string;
  deviceId: string;
  type: "sim_change" | "failed_unlock" | "app_install" | "geofence_exit" | "tamper" | "remote_lock";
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
