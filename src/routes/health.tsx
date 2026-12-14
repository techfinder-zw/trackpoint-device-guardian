import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, Cpu, HardDrive, MemoryStick, Thermometer } from "lucide-react";
import { healthQuery } from "@/lib/data/queries";
import { pageHead } from "@/lib/seo";
import { timeAgo } from "@/lib/format";
import { useSelectedDevice } from "@/components/app/device-context";
import { fmtVal, KV, PageHeader, Panel, StatCard } from "@/components/app/bits";
import { EmptyState, QueryView } from "@/components/app/states";
import { Progress } from "@/components/ui/progress";

import { FeatureGate } from "@/components/app/plan";

export const Route = createFileRoute("/health")({
  head: () =>
    pageHead("Device Health", "Battery, storage, memory and temperature for the selected device."),
  component: () => (
    <FeatureGate need="standard">
      <Health />
    </FeatureGate>
  ),
});

function Health() {
  const { deviceId } = useSelectedDevice();
  const q = useQuery(healthQuery(deviceId));
  return (
    <>
      <PageHeader title="Device Health" description="Hardware vitals reported by the device." />
      {!deviceId ? (
        <EmptyState title="No device selected" hint="Add a device first." />
      ) : (
        <QueryView
          query={q}
          loadingRows={4}
          isEmpty={(h) => h === null}
          empty={
            <EmptyState
              icon={<Activity className="h-5 w-5" />}
              title="No health data yet"
              hint="Vitals appear after the phone's first check-in."
            />
          }
        >
          {(h) =>
            h && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    label="Temperature"
                    tone={(h.temperatureC ?? 0) > 38 ? "warning" : "info"}
                    icon={<Thermometer className="h-4 w-4" />}
                    value={fmtVal(h.temperatureC, "°C", 1)}
                    sub="Battery sensor"
                  />
                  <StatCard
                    label="CPU"
                    icon={<Cpu className="h-4 w-4" />}
                    value={fmtVal(h.cpuPct, "%")}
                    sub={h.cpuPct === null ? "Not readable on modern Android" : "Load average"}
                  />
                  <StatCard
                    label="Memory"
                    tone="info"
                    icon={<MemoryStick className="h-4 w-4" />}
                    value={fmtVal(h.memoryUsedPct, "%")}
                    sub="In use"
                  />
                  <StatCard
                    label="Storage"
                    tone="warning"
                    icon={<HardDrive className="h-4 w-4" />}
                    value={
                      h.storageUsedGb === null || h.storageTotalGb === null
                        ? "—"
                        : `${h.storageUsedGb.toFixed(0)} / ${h.storageTotalGb.toFixed(0)} GB`
                    }
                    sub={
                      h.storageUsedGb !== null && h.storageTotalGb
                        ? `${Math.round((h.storageUsedGb / h.storageTotalGb) * 100)}% used`
                        : undefined
                    }
                  />
                </div>
                <div className="grid gap-6 xl:grid-cols-3">
                  <Panel title="Battery level · last 24 h" className="xl:col-span-2">
                    {h.batteryHistory.length < 2 ? (
                      <EmptyState title="Not enough readings yet" />
                    ) : (
                      <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={h.batteryHistory}>
                            <defs>
                              <linearGradient id="bat" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.4} />
                                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid stroke="var(--border)" vertical={false} />
                            <XAxis
                              dataKey="time"
                              stroke="var(--muted-foreground)"
                              fontSize={11}
                              tickLine={false}
                              axisLine={false}
                              minTickGap={32}
                            />
                            <YAxis
                              stroke="var(--muted-foreground)"
                              fontSize={11}
                              tickLine={false}
                              axisLine={false}
                              domain={[0, 100]}
                              unit="%"
                            />
                            <Tooltip
                              contentStyle={{
                                background: "var(--popover)",
                                border: "1px solid var(--border)",
                                borderRadius: 8,
                              }}
                            />
                            <Area
                              type="monotone"
                              dataKey="value"
                              name="Battery"
                              stroke="var(--primary)"
                              strokeWidth={2}
                              fill="url(#bat)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </Panel>
                  <Panel title="Battery">
                    <div className="mb-2 flex justify-between text-sm">
                      <span>Charge</span>
                      <span className="font-mono">{fmtVal(h.batteryPercent, "%")}</span>
                    </div>
                    <Progress value={h.batteryPercent ?? 0} className="mb-4" />
                    <KV
                      k="Battery health"
                      v={<span className="capitalize">{h.batteryHealth ?? "—"}</span>}
                    />
                    <KV k="Uptime" v={fmtVal(h.uptimeHours, " h")} />
                    <KV
                      k="Storage free"
                      v={
                        h.storageUsedGb === null || h.storageTotalGb === null
                          ? "—"
                          : `${(h.storageTotalGb - h.storageUsedGb).toFixed(0)} GB`
                      }
                    />
                    <KV k="Reported" v={timeAgo(h.recordedAt)} />
                  </Panel>
                </div>
              </div>
            )
          }
        </QueryView>
      )}
    </>
  );
}
