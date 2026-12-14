import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Gauge, MapPin, Navigation, RefreshCw } from "lucide-react";
import { historyQuery } from "@/lib/data/queries";
import { pageHead } from "@/lib/seo";
import { fmtCoord, fmtTime, timeAgo } from "@/lib/format";
import { useCurrentDevice } from "@/components/app/use-device";
import { Battery, KV, LostModeBadge, PageHeader, Panel, StatusBadge } from "@/components/app/bits";
import { MapView } from "@/components/app/map-view";
import { EmptyState, ErrorState, LoadingState, QueryView } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

import { FeatureGate } from "@/components/app/plan";

export const Route = createFileRoute("/live")({
  head: () => pageHead("Live Tracking", "Follow the selected device on the map."),
  component: () => (
    <FeatureGate need="standard">
      <LiveTracking />
    </FeatureGate>
  ),
});

function LiveTracking() {
  const { device, deviceId, query } = useCurrentDevice();
  const history = useQuery(historyQuery(deviceId));
  const [selected, setSelected] = useState<string | null>(null);
  const points = history.data?.slice(0, 50) ?? [];
  const current = points.find((p) => p.id === selected) ?? points[0];

  return (
    <>
      <PageHeader
        title="Live Tracking"
        description={device ? `Following ${device.name}` : "Select a device"}
        actions={
          <Button
            variant="outline"
            onClick={() => void history.refetch()}
            disabled={history.isFetching}
          >
            <RefreshCw className={cn("mr-2 h-4 w-4", history.isFetching && "animate-spin")} />
            Refresh
          </Button>
        }
      />
      {device?.status === "offline" && (
        <div className="mb-4 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
          This device is offline. Last check-in: {timeAgo(device.lastSyncAt)}.
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          {/* isLoading, not isPending: with no device the query is disabled, so show an empty map */}
          {history.isLoading ? (
            <LoadingState rows={1} className="[&>*]:h-[560px]" />
          ) : history.isError ? (
            <ErrorState onRetry={() => void history.refetch()} />
          ) : (
            <MapView
              height={560}
              path={points}
              selectedId={current?.id}
              onSelect={setSelected}
              markers={
                current && device
                  ? [
                      {
                        id: device.id,
                        lat: current.lat,
                        lng: current.lng,
                        label: device.name,
                        tone: device.status === "offline" ? "muted" : "primary",
                      },
                    ]
                  : []
              }
            />
          )}
        </div>
        <div className="space-y-6">
          <Panel title="Location details" action={device?.lostMode ? <LostModeBadge /> : undefined}>
            {query.isLoading || history.isLoading ? (
              <LoadingState rows={4} />
            ) : device && current ? (
              <>
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-medium">{device.name}</span>
                  <StatusBadge status={device.status} />
                </div>
                <KV k="Place" v={current.label} />
                <KV
                  k="Coordinates"
                  v={
                    <span className="font-mono text-xs">
                      {fmtCoord(current.lat)}, {fmtCoord(current.lng)}
                    </span>
                  }
                />
                <KV
                  k="GPS accuracy"
                  v={current.accuracyM === null ? "—" : `± ${current.accuracyM} m`}
                />
                <KV k="Speed" v={`${current.speedKmh} km/h`} />
                <KV
                  k="Battery"
                  v={<Battery pct={device.batteryPercent} charging={device.isCharging} />}
                />
                <KV k="Recorded" v={timeAgo(current.recordedAt)} />
              </>
            ) : (
              <EmptyState
                title="No location available"
                hint="The device hasn't reported a location in the last 24 hours."
              />
            )}
          </Panel>
          <Panel title="Recent points">
            <QueryView
              query={history}
              isEmpty={(h) => h.length === 0}
              empty={
                <EmptyState
                  icon={<MapPin className="h-5 w-5" />}
                  title="No history yet"
                  hint="Points appear after the phone checks in."
                />
              }
            >
              {() => (
                <ScrollArea className="h-64 pr-3">
                  <ul className="space-y-1">
                    {points.map((p) => (
                      <li key={p.id}>
                        <button
                          onClick={() => setSelected(p.id)}
                          className={cn(
                            "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-accent",
                            current?.id === p.id && "bg-accent",
                          )}
                        >
                          <Navigation className="h-4 w-4 text-primary" />
                          <span className="min-w-0 truncate">{p.label}</span>
                          <span className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Gauge className="h-3 w-3" />
                            {fmtTime(p.recordedAt)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </ScrollArea>
              )}
            </QueryView>
          </Panel>
        </div>
      </div>
    </>
  );
}
