import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Lock, ShieldAlert, ShieldCheck, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { devicesQuery, securityQuery } from "@/lib/data/queries";
import { pageHead } from "@/lib/seo";
import { timeAgo } from "@/lib/format";
import { DemoBadge, PageHeader, Panel, SeverityBadge, StatCard } from "@/components/app/bits";
import { EmptyState, QueryView } from "@/components/app/states";
import { useCurrentDevice } from "@/components/app/use-device";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/security")({
  head: () => pageHead("Security Centre", "Security events and remote actions for your devices."),
  component: Security,
});

function Security() {
  const q = useQuery(securityQuery);
  const devices = useQuery(devicesQuery);
  const { device } = useCurrentDevice();
  const name = (id: string) => devices.data?.find((d) => d.id === id)?.name ?? id;
  const open = q.data?.filter((e) => !e.resolved) ?? [];
  const action = (label: string) => toast.info(`${label} needs the device connection, which isn't set up yet.`);
  return (
    <>
      <PageHeader title="Security Centre" description="Alerts and remote actions." actions={<DemoBadge />} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Open alerts" tone={open.length ? "destructive" : "success"} icon={<ShieldAlert className="h-4 w-4" />} value={q.isPending ? "—" : open.length} />
        <StatCard label="Critical" tone="warning" icon={<ShieldAlert className="h-4 w-4" />} value={q.isPending ? "—" : open.filter((e) => e.severity === "critical").length} />
        <StatCard label="Protection" tone="success" icon={<ShieldCheck className="h-4 w-4" />} value="Active" sub="Tamper alerts on" />
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Security events" className="xl:col-span-2">
          <QueryView query={q} isEmpty={(e) => e.length === 0} empty={<EmptyState icon={<ShieldCheck className="h-5 w-5" />} title="All clear" hint="No security events recorded." />}>
            {(events) => (
              <ul className="divide-y divide-border">
                {events.map((e) => (
                  <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-3">
                    <div className="min-w-0">
                      <p className="font-medium">{e.title}</p>
                      <p className="text-sm text-muted-foreground">{e.description}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{name(e.deviceId)} · {timeAgo(e.occurredAt)}{e.resolved && " · Resolved"}</p>
                    </div>
                    <SeverityBadge severity={e.severity} />
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </Panel>
        <Panel title={`Remote actions${device ? ` · ${device.name}` : ""}`}>
          <div className="space-y-2">
            <Button variant="outline" className="w-full justify-start" onClick={() => action("Remote lock")}><Lock className="mr-2 h-4 w-4" />Lock device</Button>
            <Button variant="outline" className="w-full justify-start" onClick={() => action("Play sound")}><Volume2 className="mr-2 h-4 w-4" />Play sound</Button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Actions are sent only to devices you own and require the TrackPoint Android app.</p>
        </Panel>
      </div>
    </>
  );
}
