// Data-source boundary. Pages depend only on this interface, so swapping the demo
// adapter for a Lovable Cloud (Supabase) adapter later touches one file.
import type {
  ActivityItem, AppNotification, Device, Geofence, HealthSnapshot, LocationPoint, SecurityEvent,
} from "./types";
import * as demo from "./demo-data";

export interface TrackPointDataSource {
  readonly kind: "demo" | "cloud";
  listDevices(): Promise<Device[]>;
  getHistory(deviceId: string): Promise<LocationPoint[]>;
  getHealth(deviceId: string): Promise<HealthSnapshot>;
  listSecurityEvents(): Promise<SecurityEvent[]>;
  listGeofences(): Promise<Geofence[]>;
  listNotifications(): Promise<AppNotification[]>;
  listActivity(): Promise<ActivityItem[]>;
}

const delay = <T,>(v: T, ms = 450) => new Promise<T>((r) => setTimeout(() => r(v), ms));

export const demoSource: TrackPointDataSource = {
  kind: "demo",
  listDevices: () => delay(demo.demoDevices()),
  getHistory: (id) => delay(demo.demoHistory(id)),
  getHealth: (id) => delay(demo.demoHealth(id)),
  listSecurityEvents: () => delay(demo.demoSecurityEvents()),
  listGeofences: () => delay(demo.demoGeofences()),
  listNotifications: () => delay(demo.demoNotifications()),
  listActivity: () => delay(demo.demoActivity()),
};

// TODO(cloud): implement `cloudSource` with the Supabase browser client once Lovable Cloud
// and the schema in docs/supabase-architecture.md exist. Use only the publishable key; row-level
// security scoped to auth.uid() enforces single-owner access. Never ship a service-role key.
export const dataSource: TrackPointDataSource = demoSource;
