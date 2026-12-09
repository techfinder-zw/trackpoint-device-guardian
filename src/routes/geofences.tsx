import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Hexagon, Plus } from "lucide-react";
import { toast } from "sonner";
import { geofencesQuery } from "@/lib/data/queries";
import { pageHead } from "@/lib/seo";
import { DemoBadge, PageHeader, Panel } from "@/components/app/bits";
import { MapView } from "@/components/app/map-view";
import { EmptyState, QueryView } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/geofences")({
  head: () => pageHead("Geofences", "Zones that alert you when a device enters or leaves."),
  component: Geofences,
});

function Geofences() {
  const q = useQuery(geofencesQuery);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  return (
    <>
      <PageHeader title="Geofences" description="Get alerted when a device enters or leaves a zone."
        actions={<><DemoBadge /><Button onClick={() => toast.info("Creating zones becomes available once the backend is connected.")}><Plus className="mr-2 h-4 w-4" />New zone</Button></>} />
      <QueryView query={q} isEmpty={(g) => g.length === 0} empty={<EmptyState icon={<Hexagon className="h-5 w-5" />} title="No zones yet" hint="Create a zone around home, work or school." />}>
        {(zones) => {
          const live = zones.map((z) => ({ ...z, active: overrides[z.id] ?? z.active }));
          return (
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
              <MapView height={480} geofences={live} />
              <Panel title={`${live.length} zones`}>
                <ul className="divide-y divide-border">
                  {live.map((z) => (
                    <li key={z.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{z.name}</p>
                        <p className="text-xs text-muted-foreground">{z.radiusM} m · {[z.alertOnEnter && "enter", z.alertOnExit && "exit"].filter(Boolean).join(" & ") || "no alerts"} · {z.deviceIds.length} devices</p>
                      </div>
                      <Switch checked={z.active} aria-label={`Toggle ${z.name}`} onCheckedChange={(v) => setOverrides((o) => ({ ...o, [z.id]: v }))} />
                    </li>
                  ))}
                </ul>
              </Panel>
            </div>
          );
        }}
      </QueryView>
    </>
  );
}
