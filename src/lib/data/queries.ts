import { queryOptions } from "@tanstack/react-query";
import { dataSource } from "./source";

// Devices report every few minutes; poll so the dashboard stays current.
const LIVE = 30_000;

export const devicesQuery = queryOptions({
  queryKey: ["devices"],
  queryFn: () => dataSource.listDevices(),
  refetchInterval: LIVE,
});
export const historyQuery = (id: string) =>
  queryOptions({
    queryKey: ["history", id],
    queryFn: () => dataSource.getHistory(id),
    refetchInterval: LIVE,
    enabled: Boolean(id),
  });
export const weekHistoryQuery = (id: string) =>
  queryOptions({
    queryKey: ["history-week", id],
    queryFn: () => dataSource.getHistory(id, { sinceHours: 24 * 7, limit: 10_000 }),
    enabled: Boolean(id),
  });
export const healthQuery = (id: string) =>
  queryOptions({
    queryKey: ["health", id],
    queryFn: () => dataSource.getHealth(id),
    refetchInterval: LIVE,
    enabled: Boolean(id),
  });
export const securityQuery = queryOptions({
  queryKey: ["security"],
  queryFn: () => dataSource.listSecurityEvents(),
  refetchInterval: LIVE,
});
export const geofencesQuery = queryOptions({
  queryKey: ["geofences"],
  queryFn: () => dataSource.listGeofences(),
});
export const notificationsQuery = queryOptions({
  queryKey: ["notifications"],
  queryFn: () => dataSource.listNotifications(),
  refetchInterval: LIVE,
});
export const activityQuery = queryOptions({
  queryKey: ["activity"],
  queryFn: () => dataSource.listActivity(),
  refetchInterval: LIVE,
});
export const commandsQuery = (id: string) =>
  queryOptions({
    queryKey: ["commands", id],
    queryFn: () => dataSource.listCommands(id),
    refetchInterval: 10_000,
    enabled: Boolean(id),
  });
