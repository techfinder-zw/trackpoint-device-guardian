import { useQuery } from "@tanstack/react-query";
import { devicesQuery } from "@/lib/data/queries";
import { useSelectedDevice } from "./device-context";

export function useCurrentDevice() {
  const { deviceId } = useSelectedDevice();
  const q = useQuery(devicesQuery);
  return { query: q, device: q.data?.find((d) => d.id === deviceId) ?? null, deviceId };
}
