import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clock, Globe, MousePointerClick } from "lucide-react";
import { webActivityQuery } from "@/lib/data/queries";
import { pageHead } from "@/lib/seo";
import { timeAgo } from "@/lib/format";
import { PageHeader, Panel, StatCard } from "@/components/app/bits";
import { EmptyState, QueryView } from "@/components/app/states";
import { FeatureGate } from "@/components/app/plan";
import { useCurrentDevice } from "@/components/app/use-device";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/web-activity")({
  head: () =>
    pageHead("Websites & Screen Time", "Sites visited and time spent on your managed devices."),
  component: () => (
    <FeatureGate need="advanced">
      <WebActivity />
    </FeatureGate>
  ),
});

function fmtMins(seconds: number): string {
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

function WebActivity() {
  const { device, deviceId } = useCurrentDevice();
  const q = useQuery(webActivityQuery(deviceId));
  const rows = [...(q.data ?? [])].sort((a, b) => b.seconds - a.seconds);
  const totalSecs = rows.reduce((s, r) => s + r.seconds, 0);
  const totalVisits = rows.reduce((s, r) => s + r.visits, 0);

  return (
    <>
      <PageHeader
        title="Websites & Screen Time"
        description={
          device
            ? `Browsing activity on ${device.name}`
            : "Select a device to view its web activity."
        }
      />
      {!device ? (
        <EmptyState title="No device selected" hint="Choose a device from the top bar." />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Sites"
              icon={<Globe className="h-4 w-4" />}
              value={q.isPending ? "—" : rows.length}
            />
            <StatCard
              label="Screen time"
              tone="info"
              icon={<Clock className="h-4 w-4" />}
              value={q.isPending ? "—" : fmtMins(totalSecs)}
            />
            <StatCard
              label="Visits"
              tone="warning"
              icon={<MousePointerClick className="h-4 w-4" />}
              value={q.isPending ? "—" : totalVisits}
            />
          </div>
          <Panel title="Sites visited">
            <QueryView
              query={q}
              isEmpty={(d) => d.length === 0}
              empty={
                <EmptyState
                  icon={<Globe className="h-5 w-5" />}
                  title="No web activity yet"
                  hint="Website and screen-time reporting needs the on-device filter; it will appear here once that ships."
                />
              }
            >
              {() => (
                <ul className="divide-y divide-border">
                  {rows.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{r.host}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {r.visits} visit{r.visits === 1 ? "" : "s"} · last {timeAgo(r.occurredAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {r.category && <Badge variant="outline">{r.category}</Badge>}
                        <span className="text-sm text-muted-foreground">{fmtMins(r.seconds)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </QueryView>
          </Panel>
        </>
      )}
    </>
  );
}
