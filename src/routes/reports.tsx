import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Clock, Route as RouteIcon, ShieldAlert } from "lucide-react";
import { securityQuery, weekHistoryQuery } from "@/lib/data/queries";
import type { LocationPoint } from "@/lib/data/types";
import { pageHead } from "@/lib/seo";
import { useSelectedDevice } from "@/components/app/device-context";
import { PageHeader, Panel, StatCard } from "@/components/app/bits";
import { EmptyState, QueryView } from "@/components/app/states";

import { FeatureGate } from "@/components/app/plan";

export const Route = createFileRoute("/reports")({
  head: () => pageHead("Reports", "Weekly movement and security summaries."),
  component: () => (
    <FeatureGate need="standard">
      <Reports />
    </FeatureGate>
  ),
});

function distanceM(a: LocationPoint, b: LocationPoint) {
  const R = 6_371_000,
    rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad,
    dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Per-day distance and update counts for the last 7 days (GPS jitter under 25 m ignored). */
function weekly(points: LocationPoint[], now = new Date()) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    return {
      start: d.getTime(),
      day: d.toLocaleDateString([], { weekday: "short" }),
      km: 0,
      points: 0,
    };
  });
  const asc = [...points].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
  asc.forEach((p, i) => {
    const t = new Date(p.recordedAt).getTime();
    const bucket = [...days].reverse().find((d) => t >= d.start);
    if (!bucket) return;
    bucket.points += 1;
    const prev = asc[i - 1];
    if (prev) {
      const m = distanceM(prev, p);
      if (m >= 25) bucket.km += m / 1000;
    }
  });
  return days.map((d) => ({ day: d.day, km: Math.round(d.km * 10) / 10, points: d.points }));
}

function Reports() {
  const { deviceId } = useSelectedDevice();
  const h = useQuery(weekHistoryQuery(deviceId));
  const s = useQuery(securityQuery);
  const weekAgo = Date.now() - 7 * 86_400_000;
  const weekEvents = s.data?.filter(
    (e) => e.deviceId === deviceId && new Date(e.occurredAt).getTime() >= weekAgo,
  ).length;
  return (
    <>
      <PageHeader title="Reports" description="The selected device over the past 7 days." />
      {!deviceId ? (
        <EmptyState title="No device selected" hint="Add a device first." />
      ) : (
        <QueryView query={h} loadingRows={4}>
          {(pts) => {
            const data = weekly(pts);
            return (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-3">
                  <StatCard
                    label="Distance"
                    icon={<RouteIcon className="h-4 w-4" />}
                    value={`${data.reduce((a, b) => a + b.km, 0).toFixed(1)} km`}
                    sub="Straight lines between reported points"
                  />
                  <StatCard
                    label="Location updates"
                    tone="info"
                    icon={<Clock className="h-4 w-4" />}
                    value={pts.length}
                  />
                  <StatCard
                    label="Security events"
                    tone="warning"
                    icon={<ShieldAlert className="h-4 w-4" />}
                    value={weekEvents ?? "â€”"}
                  />
                </div>
                <Panel title="Distance per day (km)">
                  {pts.length === 0 ? (
                    <EmptyState title="No locations this week" />
                  ) : (
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data}>
                          <CartesianGrid stroke="var(--border)" vertical={false} />
                          <XAxis
                            dataKey="day"
                            stroke="var(--muted-foreground)"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis
                            stroke="var(--muted-foreground)"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                          />
                          <Tooltip
                            cursor={{ fill: "var(--accent)" }}
                            contentStyle={{
                              background: "var(--popover)",
                              border: "1px solid var(--border)",
                              borderRadius: 8,
                            }}
                          />
                          <Bar dataKey="km" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </Panel>
              </div>
            );
          }}
        </QueryView>
      )}
    </>
  );
}
