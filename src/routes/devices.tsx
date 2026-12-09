import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Plus, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { devicesQuery } from "@/lib/data/queries";
import { pageHead } from "@/lib/seo";
import { timeAgo } from "@/lib/format";
import { useSelectedDevice } from "@/components/app/device-context";
import { Battery, KV, PageHeader, StatusBadge } from "@/components/app/bits";
import { EmptyState, QueryView } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/devices")({
  head: () => pageHead("Devices", "Manage the Android devices linked to your account."),
  component: Devices,
});

function Devices() {
  const q = useQuery(devicesQuery);
  const { deviceId, setDeviceId } = useSelectedDevice();
  return (
    <>
      <PageHeader title="Devices" description="All Android devices linked to your account."
        actions={<Button onClick={() => toast.info("Device pairing becomes available once the backend is connected.")}><Plus className="mr-2 h-4 w-4" />Add device</Button>} />
      <QueryView query={q} isEmpty={(d) => d.length === 0} empty={<EmptyState icon={<Smartphone className="h-5 w-5" />} title="No devices yet" hint="Install the TrackPoint Android app and pair it to see it here." />}>
        {(list) => (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.map((d) => (
              <div key={d.id} className={cn("rounded-xl border bg-card p-5", d.id === deviceId ? "border-primary/60" : "border-border")}>
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="rounded-lg bg-muted p-2.5"><Smartphone className="h-5 w-5" /></span>
                    <div className="min-w-0"><p className="truncate font-semibold">{d.name}</p><p className="truncate text-xs text-muted-foreground">{d.model}</p></div>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
                <KV k="Battery" v={<Battery pct={d.batteryPercent} charging={d.isCharging} />} />
                <KV k="Connectivity" v={<span className="capitalize">{d.connectivity}</span>} />
                <KV k="Android" v={d.androidVersion} />
                <KV k="App version" v={d.appVersion} />
                <KV k="Last sync" v={timeAgo(d.lastSyncAt)} />
                <div className="mt-4 flex gap-2">
                  <Button size="sm" variant={d.id === deviceId ? "secondary" : "outline"} onClick={() => setDeviceId(d.id)} disabled={d.id === deviceId}>{d.id === deviceId ? "Selected" : "Select"}</Button>
                  <Button size="sm" variant="ghost" asChild><Link to="/live" onClick={() => setDeviceId(d.id)}>Track</Link></Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </QueryView>
    </>
  );
}
