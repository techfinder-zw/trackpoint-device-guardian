import { createContext, useContext, useState, type ReactNode } from "react";

interface Ctx { deviceId: string; setDeviceId: (id: string) => void }
const DeviceCtx = createContext<Ctx | null>(null);

export function DeviceProvider({ children }: { children: ReactNode }) {
  const [deviceId, setDeviceId] = useState("dev-1");
  return <DeviceCtx.Provider value={{ deviceId, setDeviceId }}>{children}</DeviceCtx.Provider>;
}
export function useSelectedDevice() {
  const c = useContext(DeviceCtx);
  if (!c) throw new Error("useSelectedDevice must be used inside DeviceProvider");
  return c;
}
