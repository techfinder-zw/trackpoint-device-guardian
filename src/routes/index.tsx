import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BatteryMedium, Crosshair, MapPin, RefreshCw, Smartphone, Wifi } from "lucide-react";
import { activityQuery, devicesQuery } from "@/lib/data/queries";
import { pageHead } from "@/lib/seo";
import { fmtCoord, timeAgo } from "@/lib/format";
import { useCurrentDevice } from "@/components/app/use-device";
import { useSelectedDevice } from "@/components/app/device-context";
import {
  Battery,
  KV,
  PageHeader,
  Panel,
  StatCard,
  StatusBadge,
  StatusDot,
} from "@/components/app/bits";
import { MapView } from "@/components/app/map-view";
import { ActivityFeed } from "@/components/app/activity-feed";
import { EmptyState, LoadingState, QueryView } from "@/components/app/states";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead("Overview", "Status, battery and last known location for your Android devices."),
  component: Overview,
});

function Overview() {
  const { device, query } = useCurrentDevice();
  const devices = useQuery(devicesQuery);
  const activity = useQuery(activityQuery);
  const { setDeviceId } = useSelectedDevice();
  const onlineCount = devices.data?.filter((d) => d.status !== "offline").length ?? 0;

  return (
    <>
      <PageHeader
        title="Overview"
        description="A snapshot of the selected device and your fleet."
        actions={
          <Button asChild>
            <Link to="/live">
              <Crosshair className="mr-2 h-4 w-4" />
              Open live tracking
            </Link>
          </Button>
        }
      />

      {query.isPending ? (
        <LoadingState rows={2} className="mb-6" />
      ) : device ? (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Device status"
            icon={<Smartphone className="h-4 w-4" />}
            value={<StatusBadge status={device.status} />}
            sub={device.model}
          />
          <StatCard
            label="Battery"
            tone={
              device.batteryPercent !== null && device.batteryPercent < 20
                ? "destructive"
                : "success"
            }
            icon={<BatteryMedium className="h-4 w-4" />}
            value={<Battery pct={device.batteryPercent} charging={device.isCharging} />}
            sub={device.isCharging ? "Charging" : "On battery"}
          />
          <StatCard
            label="Connectivity"
            tone="info"
            icon={<Wifi className="h-4 w-4" />}
            value={<span className="capitalize">{device.connectivity ?? "—"}</span>}
            sub={
              device.signalStrength === null
                ? "No signal data"
                : `Signal ${device.signalStrength}/4`
            }
          />
          <StatCard
            label="Last sync"
            tone={device.status === "offline" ? "warning" : "primary"}
            icon={<RefreshCw className="h-4 w-4" />}
            value={timeAgo(device.lastSyncAt)}
            sub={
              device.lastSyncAt
                ? new Date(device.lastSyncAt).toLocaleString()
                : "Waiting for first check-in"
            }
          />
        </div>
      ) : (
        <EmptyState
          title="No devices yet"
          hint="Add your phone on the Devices page, then pair it with the Night Lock app."
        />
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel
            title="Last known location"
            action={
              device?.lastLocation && (
                <span className="text-xs text-muted-foreground">
                  {timeAgo(device.lastLocation.recordedAt)}
                </span>
              )
            }
          >
            {device?.lastLocation ? (
              <>
                <MapView
                  height={360}
                  markers={(devices.data ?? [])
                    .filter((d) => d.lastLocation)
                    .map((d) => ({
                      id: d.id,
                      lat: d.lastLocation!.lat,
                      lng: d.lastLocation!.lng,
                      label: d.name,
                      tone: d.id === device.id ? "primary" : "muted",
                    }))}
                  onSelect={setDeviceId}
                />
                <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
                  <KV
                    k="Place"
                    v={
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        {device.lastLocation.label}
                      </span>
                    }
                  />
                  <KV
                    k="GPS accuracy"
                    v={
                      device.lastLocation.accuracyM === null
                        ? "—"
                        : `± ${device.lastLocation.accuracyM} m`
                    }
                  />
                  <KV
                    k="Latitude"
                    v={<span className="font-mono">{fmtCoord(device.lastLocation.lat)}</span>}
                  />
                  <KV
                    k="Longitude"
                    v={<span className="font-mono">{fmtCoord(device.lastLocation.lng)}</span>}
                  />
                </div>
              </>
            ) : query.isPending ? (
              <LoadingState rows={4} />
            ) : (
              <EmptyState title="No location yet" hint="This device hasn't reported a location." />
            )}
          </Panel>
          <Panel title={`Devices · ${onlineCount}/${devices.data?.length ?? 0} online`}>
            <QueryView
              query={devices}
              isEmpty={(d) => d.length === 0}
              empty={<EmptyState title="No devices yet" hint="Add a device on the Devices page." />}
            >
              {(list) => (
                <div className="divide-y divide-border">
                  {list.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => setDeviceId(d.id)}
                      className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3 text-left hover:bg-accent/40 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <StatusDot status={d.status} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{d.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {d.model}
                          </span>
                        </span>
                      </span>
                      <Battery pct={d.batteryPercent} charging={d.isCharging} />
                      <span className="hidden text-xs capitalize text-muted-foreground sm:block">
                        {d.connectivity ?? "—"}
                      </span>
                      <span className="hidden text-xs text-muted-foreground sm:block">
                        {timeAgo(d.lastSyncAt)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </QueryView>
          </Panel>
        </div>
        <Panel
          title="Recent activity"
          action={
            <Link to="/notifications" className="text-xs text-primary hover:underline">
              View all
            </Link>
          }
        >
          <QueryView
            query={activity}
            isEmpty={(a) => a.length === 0}
            empty={<EmptyState title="No activity yet" />}
            loadingRows={5}
          >
            {(items) => <ActivityFeed items={items} />}
          </QueryView>
        </Panel>
      </div>
    </>
  );
}
