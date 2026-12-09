import { queryOptions } from "@tanstack/react-query";
import { dataSource } from "./source";

export const devicesQuery = queryOptions({ queryKey: ["devices"], queryFn: () => dataSource.listDevices() });
export const historyQuery = (id: string) => queryOptions({ queryKey: ["history", id], queryFn: () => dataSource.getHistory(id) });
export const healthQuery = (id: string) => queryOptions({ queryKey: ["health", id], queryFn: () => dataSource.getHealth(id) });
export const securityQuery = queryOptions({ queryKey: ["security"], queryFn: () => dataSource.listSecurityEvents() });
export const geofencesQuery = queryOptions({ queryKey: ["geofences"], queryFn: () => dataSource.listGeofences() });
export const notificationsQuery = queryOptions({ queryKey: ["notifications"], queryFn: () => dataSource.listNotifications() });
export const activityQuery = queryOptions({ queryKey: ["activity"], queryFn: () => dataSource.listActivity() });
