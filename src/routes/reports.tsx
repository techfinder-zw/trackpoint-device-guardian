import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Clock, Route as RouteIcon, ShieldAlert } from "lucide-react";
import { historyQuery, securityQuery } from "@/lib/data/queries";
import { pageHead } from "@/lib/seo";
import { useSelectedDevice } from "@/components/app/device-context";
import { DemoBadge, PageHeader, Panel, StatCard } from "@/components/app/bits";
import { QueryView } from "@/components/app/states";

export const Route = createFileRoute("/reports")({
  head: () => pageHead("Reports", "Weekly movement and security summaries."),
  component: Reports,
});

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function Reports() {
  const { deviceId } = useSelectedDevice();
  const h = useQuery(historyQuery(deviceId));
  const s = useQuery(securityQuery);
  return (
    <>
      <PageHeader title="Reports" description="Summary for the past 7 days." actions={<DemoBadge label="Demo report" />} />
      <QueryView query={h} loadingRows={4}>
        {(pts) => {
          const data = days.map((d, i) => ({ day: d, km: Math.round(((pts[i]?.speedKmh ?? 10) + 8) * 0.6), points: 20 + ((pts[i]?.accuracyM ?? 5) * 3) }));
          return (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <StatCard label="Distance" icon={<RouteIcon className="h-4 w-4" />} value={`${data.reduce((a, b) => a + b.km, 0)} km`} sub="Estimated" />
                <StatCard label="Location updates" tone="info" icon={<Clock className="h-4 w-4" />} value={data.reduce((a, b) => a + b.points, 0)} />
                <StatCard label="Security events" tone="warning" icon={<ShieldAlert className="h-4 w-4" />} value={s.data?.length ?? "—"} />
              </div>
              <Panel title="Distance per day (km)">
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data}>
                      <CartesianGrid stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip cursor={{ fill: "var(--accent)" }} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                      <Bar dataKey="km" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
            </div>
          );
        }}
      </QueryView>
    </>
  );
}
