import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { devicesQuery } from "@/lib/data/queries";

interface Ctx {
  deviceId: string;
  setDeviceId: (id: string) => void;
}
const DeviceCtx = createContext<Ctx | null>(null);
const KEY = "trackpoint.selectedDevice";

export function DeviceProvider({ children }: { children: ReactNode }) {
  const [deviceId, setDeviceIdState] = useState("");
  const devices = useQuery(devicesQuery);

  const setDeviceId = (id: string) => {
    setDeviceIdState(id);
    try {
      localStorage.setItem(KEY, id);
    } catch {
      /* storage unavailable */
    }
  };

  // Keep the selection valid: restore the last choice, else the first device.
  useEffect(() => {
    const list = devices.data;
    if (!list) return;
    if (list.some((d) => d.id === deviceId)) return;
    let saved = "";
    try {
      saved = localStorage.getItem(KEY) ?? "";
    } catch {
      /* ignore */
    }
    const next = list.find((d) => d.id === saved)?.id ?? list[0]?.id ?? "";
    if (next !== deviceId) setDeviceIdState(next);
  }, [devices.data, deviceId]);

  return <DeviceCtx.Provider value={{ deviceId, setDeviceId }}>{children}</DeviceCtx.Provider>;
}
export function useSelectedDevice() {
  const c = useContext(DeviceCtx);
  if (!c) throw new Error("useSelectedDevice must be used inside DeviceProvider");
  return c;
}
