import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Cpu, HardDrive, MemoryStick, Thermometer } from "lucide-react";
import { healthQuery } from "@/lib/data/queries";
import { pageHead } from "@/lib/seo";
import { useSelectedDevice } from "@/components/app/device-context";
import { DemoBadge, KV, PageHeader, Panel, StatCard } from "@/components/app/bits";
import { QueryView } from "@/components/app/states";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/health")({
  head: () => pageHead("Device Health", "Battery, storage, memory and temperature for the selected device."),
  component: Health,
});

function Health() {
  const { deviceId } = useSelectedDevice();
  const q = useQuery(healthQuery(deviceId));
  return (
    <>
      <PageHeader title="Device Health" description="Hardware vitals reported by the device." actions={<DemoBadge />} />
      <QueryView query={q} loadingRows={4}>
        {(h) => (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Temperature" tone={h.temperatureC > 38 ? "warning" : "info"} icon={<Thermometer className="h-4 w-4" />} value={`${h.temperatureC}°C`} sub="Battery sensor" />
              <StatCard label="CPU" icon={<Cpu className="h-4 w-4" />} value={`${h.cpuPct}%`} sub="Average, last hour" />
              <StatCard label="Memory" tone="info" icon={<MemoryStick className="h-4 w-4" />} value={`${h.memoryUsedPct}%`} sub="In use" />
              <StatCard label="Storage" tone="warning" icon={<HardDrive className="h-4 w-4" />} value={`${h.storageUsedGb} / ${h.storageTotalGb} GB`} sub={`${Math.round((h.storageUsedGb / h.storageTotalGb) * 100)}% used`} />
            </div>
            <div className="grid gap-6 xl:grid-cols-3">
              <Panel title="Battery level · last 24 h" className="xl:col-span-2">
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={h.batteryHistory}>
                      <defs><linearGradient id="bat" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.4} /><stop offset="100%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs>
                      <CartesianGrid stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="time" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} interval={3} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} unit="%" />
                      <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                      <Area type="monotone" dataKey="value" name="Battery" stroke="var(--primary)" strokeWidth={2} fill="url(#bat)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
              <Panel title="Battery">
                <div className="mb-2 flex justify-between text-sm"><span>Charge</span><span className="font-mono">{h.batteryPercent}%</span></div>
                <Progress value={h.batteryPercent} className="mb-4" />
                <KV k="Battery health" v={<span className="capitalize">{h.batteryHealth}</span>} />
                <KV k="Uptime" v={`${h.uptimeHours} h`} />
                <KV k="Storage free" v={`${h.storageTotalGb - h.storageUsedGb} GB`} />
              </Panel>
            </div>
          </div>
        )}
      </QueryView>
    </>
  );
}
