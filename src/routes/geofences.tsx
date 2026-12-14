import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Hexagon, MousePointerClick, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { devicesQuery, geofencesQuery } from "@/lib/data/queries";
import { dataSource } from "@/lib/data/source";
import { pageHead } from "@/lib/seo";
import { fmtCoord } from "@/lib/format";
import { PageHeader, Panel } from "@/components/app/bits";
import { MapView } from "@/components/app/map-view";
import { EmptyState, QueryView } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import { FeatureGate } from "@/components/app/plan";

export const Route = createFileRoute("/geofences")({
  head: () => pageHead("Geofences", "Zones that alert you when a device enters or leaves."),
  component: () => (
    <FeatureGate need="standard">
      <Geofences />
    </FeatureGate>
  ),
});

interface Draft {
  name: string;
  lat: number | null;
  lng: number | null;
  radiusM: number;
  enter: boolean;
  exit: boolean;
  deviceIds: string[];
}
const blank = (deviceIds: string[]): Draft => ({
  name: "",
  lat: null,
  lng: null,
  radiusM: 200,
  enter: true,
  exit: true,
  deviceIds,
});

function Geofences() {
  const qc = useQueryClient();
  const q = useQuery(geofencesQuery);
  const devices = useQuery(devicesQuery);
  const [draft, setDraft] = useState<Draft | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["geofences"] });

  const create = useMutation({
    mutationFn: (d: Draft) =>
      dataSource.createGeofence({
        name: d.name.trim(),
        lat: d.lat!,
        lng: d.lng!,
        radiusM: d.radiusM,
        alertOnEnter: d.enter,
        alertOnExit: d.exit,
        deviceIds: d.deviceIds,
      }),
    onSuccess: () => {
      toast.success("Zone created");
      setDraft(null);
      void refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const toggle = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      dataSource.setGeofenceActive(id, active),
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => dataSource.deleteGeofence(id),
    onSuccess: () => {
      toast.success("Zone deleted");
      void refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  const zones = q.data ?? [];
  const shown =
    draft?.lat != null && draft.lng != null
      ? [
          ...zones,
          {
            id: "draft",
            name: draft.name || "New zone",
            lat: draft.lat,
            lng: draft.lng,
            radiusM: draft.radiusM,
            active: true,
          },
        ]
      : zones;
  const deviceMarkers = (devices.data ?? [])
    .filter((d) => d.lastLocation)
    .map((d) => ({
      id: d.id,
      lat: d.lastLocation!.lat,
      lng: d.lastLocation!.lng,
      label: d.name,
      tone: "muted" as const,
    }));
  const valid =
    draft &&
    draft.name.trim() &&
    draft.lat != null &&
    draft.radiusM >= 25 &&
    draft.radiusM <= 50000;

  return (
    <>
      <PageHeader
        title="Geofences"
        description="Get alerted when a device enters or leaves a zone."
        actions={
          !draft && (
            <Button onClick={() => setDraft(blank((devices.data ?? []).map((d) => d.id)))}>
              <Plus className="mr-2 h-4 w-4" />
              New zone
            </Button>
          )
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <MapView
            height={480}
            geofences={shown}
            markers={deviceMarkers}
            onMapClick={
              draft ? (p) => setDraft((d) => d && { ...d, lat: p.lat, lng: p.lng }) : undefined
            }
          />
          {draft && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MousePointerClick className="h-3.5 w-3.5" />
              Click the map to place the zone's centre.
            </p>
          )}
        </div>
        {draft ? (
          <Panel
            title="New zone"
            action={
              <Button
                size="icon"
                variant="ghost"
                aria-label="Cancel"
                onClick={() => setDraft(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            }
          >
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (valid) create.mutate(draft);
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="z-name">Name</Label>
                <Input
                  id="z-name"
                  maxLength={60}
                  placeholder="Home"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Centre</Label>
                <p className="font-mono text-xs text-muted-foreground">
                  {draft.lat != null && draft.lng != null
                    ? `${fmtCoord(draft.lat)}, ${fmtCoord(draft.lng)}`
                    : "Click the map"}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="z-r">Radius (m)</Label>
                <Input
                  id="z-r"
                  type="number"
                  min={25}
                  max={50000}
                  value={draft.radiusM}
                  onChange={(e) => setDraft({ ...draft, radiusM: Number(e.target.value) })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="z-in">Alert on enter</Label>
                <Switch
                  id="z-in"
                  checked={draft.enter}
                  onCheckedChange={(v) => setDraft({ ...draft, enter: v })}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="z-out">Alert on exit</Label>
                <Switch
                  id="z-out"
                  checked={draft.exit}
                  onCheckedChange={(v) => setDraft({ ...draft, exit: v })}
                />
              </div>
              <div className="space-y-2">
                <Label>Devices</Label>
                {(devices.data ?? []).length === 0 && (
                  <p className="text-xs text-muted-foreground">No devices yet.</p>
                )}
                {(devices.data ?? []).map((d) => (
                  <label key={d.id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={draft.deviceIds.includes(d.id)}
                      onCheckedChange={(v) =>
                        setDraft({
                          ...draft,
                          deviceIds: v
                            ? [...draft.deviceIds, d.id]
                            : draft.deviceIds.filter((x) => x !== d.id),
                        })
                      }
                    />
                    {d.name}
                  </label>
                ))}
              </div>
              <Button type="submit" className="w-full" disabled={!valid || create.isPending}>
                Create zone
              </Button>
            </form>
          </Panel>
        ) : (
          <Panel title={`${zones.length} zones`}>
            <QueryView
              query={q}
              isEmpty={(g) => g.length === 0}
              empty={
                <EmptyState
                  icon={<Hexagon className="h-5 w-5" />}
                  title="No zones yet"
                  hint="Create a zone around home, work or school."
                />
              }
            >
              {(list) => (
                <ul className="divide-y divide-border">
                  {list.map((z) => (
                    <li key={z.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{z.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {z.radiusM} m ·{" "}
                          {[z.alertOnEnter && "enter", z.alertOnExit && "exit"]
                            .filter(Boolean)
                            .join(" & ") || "no alerts"}{" "}
                          · {z.deviceIds.length} devices
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Switch
                          checked={z.active}
                          aria-label={`Toggle ${z.name}`}
                          onCheckedChange={(v) => toggle.mutate({ id: z.id, active: v })}
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${z.name}`}
                          onClick={() => remove.mutate(z.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </QueryView>
          </Panel>
        )}
      </div>
    </>
  );
}
