import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Activity, BatteryCharging, MapPin, Radio, Wifi } from "lucide-react";
import { healthQuery } from "@/lib/data/queries";
import { pageHead } from "@/lib/seo";
import { timeAgo } from "@/lib/format";
import { PageHeader, Panel, StatCard, StatusBadge, KV, fmtVal } from "@/components/app/bits";
import { EmptyState } from "@/components/app/states";
import { FeatureGate } from "@/components/app/plan";
import { useCurrentDevice } from "@/components/app/use-device";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/realtime")({
  head: () => pageHead("Real-time", "Live status and activity for your managed devices."),
  component: () => (
    <FeatureGate need="advanced">
      <Realtime />
    </FeatureGate>
  ),
});

function Realtime() {
  const { device } = useCurrentDevice();
  const q = useQuery(healthQuery(device?.id ?? ""));
  const h = q.data;

  return (
    <>
      <PageHeader
        title="Real-time"
        description={
          device ? `Live status for ${device.name}` : "Select a device to watch it live."
        }
        actions={
          device && (
            <Button asChild variant="outline" size="sm">
              <Link to="/live">
                <MapPin className="mr-2 h-4 w-4" />
                Open live map
              </Link>
            </Button>
          )
        }
      />
      {!device ? (
        <EmptyState title="No device selected" hint="Choose a device from the top bar." />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Status"
              tone={
                device.status === "online"
                  ? "success"
                  : device.status === "idle"
                    ? "warning"
                    : "destructive"
              }
              icon={<Radio className="h-4 w-4" />}
              value={<StatusBadge status={device.status} />}
              sub={
                device.lastSyncAt ? `Checked in ${timeAgo(device.lastSyncAt)}` : "No check-in yet"
              }
            />
            <StatCard
              label="Battery"
              tone="info"
              icon={<BatteryCharging className="h-4 w-4" />}
              value={device.batteryPercent === null ? "—" : `${device.batteryPercent}%`}
              sub={device.isCharging ? "Charging" : undefined}
            />
            <StatCard
              label="Connectivity"
              icon={<Wifi className="h-4 w-4" />}
              value={device.connectivity ? device.connectivity : "—"}
              sub={device.signalStrength !== null ? `${device.signalStrength}/4 bars` : undefined}
            />
            <StatCard
              label="Reporting"
              tone={device.lostMode ? "destructive" : "primary"}
              icon={<Activity className="h-4 w-4" />}
              value={
                device.lostMode ? "Every min" : `${Math.round(device.reportIntervalS / 60)} min`
              }
              sub={device.lostMode ? "Lost mode on" : undefined}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Last known location">
              {device.lastLocation ? (
                <div className="space-y-1">
                  <KV
                    k="Coordinates"
                    v={`${device.lastLocation.lat.toFixed(5)}, ${device.lastLocation.lng.toFixed(5)}`}
                  />
                  <KV
                    k="Accuracy"
                    v={
                      device.lastLocation.accuracyM === null
                        ? "—"
                        : `± ${device.lastLocation.accuracyM} m`
                    }
                  />
                  <KV k="Speed" v={`${device.lastLocation.speedKmh} km/h`} />
                  <KV k="Recorded" v={timeAgo(device.lastLocation.recordedAt)} />
                </div>
              ) : (
                <EmptyState title="No location yet" hint="The device hasn't reported a location." />
              )}
            </Panel>

            <Panel title="Live device health">
              {h ? (
                <div className="space-y-1">
                  <KV k="CPU" v={fmtVal(h.cpuPct, "%")} />
                  <KV k="Memory" v={fmtVal(h.memoryUsedPct, "%")} />
                  <KV k="Temperature" v={fmtVal(h.temperatureC, "°C")} />
                  <KV
                    k="Storage"
                    v={
                      h.storageUsedGb === null || h.storageTotalGb === null
                        ? "—"
                        : `${h.storageUsedGb} / ${h.storageTotalGb} GB`
                    }
                  />
                  <KV k="Uptime" v={fmtVal(h.uptimeHours, " h")} />
                  <KV k="Updated" v={h.recordedAt ? timeAgo(h.recordedAt) : "—"} />
                </div>
              ) : (
                <EmptyState
                  title="No live health yet"
                  hint="Health metrics appear once the device reports them."
                />
              )}
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
