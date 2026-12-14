// Data-source boundary. Pages depend only on this interface (reads via
// queries.ts, writes via the mutation methods), never on Supabase directly.
import type {
  ActivityItem,
  AppNotification,
  CommandType,
  DataUsageEntry,
  Device,
  DeviceCommand,
  Geofence,
  GeofenceInput,
  HealthSnapshot,
  InstalledApp,
  LocationPoint,
  SecurityEvent,
  WebActivityEntry,
} from "./types";
import type { OwnerPlan, Plan } from "@/lib/plan";
import { cloudSource } from "./cloud-source";

export interface TrackPointDataSource {
  readonly kind: "cloud";
  // reads
  listDevices(): Promise<Device[]>;
  getHistory(
    deviceId: string,
    opts?: { sinceHours?: number; limit?: number },
  ): Promise<LocationPoint[]>;
  getHealth(deviceId: string): Promise<HealthSnapshot | null>;
  listSecurityEvents(): Promise<SecurityEvent[]>;
  listGeofences(): Promise<Geofence[]>;
  listNotifications(): Promise<AppNotification[]>;
  listActivity(): Promise<ActivityItem[]>;
  listCommands(deviceId: string): Promise<DeviceCommand[]>;
  // subscription / tiers
  getPlan(): Promise<OwnerPlan>;
  setPlan(plan: Plan): Promise<void>;
  // monitoring (Advanced tier)
  listApps(deviceId: string): Promise<InstalledApp[]>;
  listDataUsage(deviceId: string): Promise<DataUsageEntry[]>;
  listWebActivity(deviceId: string): Promise<WebActivityEntry[]>;
  // writes
  registerDevice(name: string): Promise<{ deviceId: string; token: string }>;
  rotateDeviceToken(deviceId: string): Promise<string>;
  updateDevice(
    deviceId: string,
    patch: { name?: string; lostMode?: boolean; reportIntervalS?: number },
  ): Promise<void>;
  deleteDevice(deviceId: string): Promise<void>;
  sendCommand(deviceId: string, command: CommandType): Promise<void>;
  createGeofence(input: GeofenceInput): Promise<void>;
  setGeofenceActive(id: string, active: boolean): Promise<void>;
  deleteGeofence(id: string): Promise<void>;
  markNotificationsRead(ids: string[]): Promise<void>;
  resolveSecurityEvent(id: string): Promise<void>;
}

export const dataSource: TrackPointDataSource = cloudSource;
