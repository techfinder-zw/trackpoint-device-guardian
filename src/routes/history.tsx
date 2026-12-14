import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { historyQuery } from "@/lib/data/queries";
import { pageHead } from "@/lib/seo";
import { fmtCoord } from "@/lib/format";
import { useSelectedDevice } from "@/components/app/device-context";
import { PageHeader, Panel } from "@/components/app/bits";
import { MapView } from "@/components/app/map-view";
import { EmptyState, QueryView } from "@/components/app/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { FeatureGate } from "@/components/app/plan";

export const Route = createFileRoute("/history")({
  head: () => pageHead("Location History", "Past locations recorded for the selected device."),
  component: () => (
    <FeatureGate need="standard">
      <History />
    </FeatureGate>
  ),
});

function History() {
  const { deviceId } = useSelectedDevice();
  const history = useQuery(historyQuery(deviceId));
  const [sel, setSel] = useState<string | undefined>();
  return (
    <>
      <PageHeader
        title="Location History"
        description="Locations recorded by the selected device in the last 24 hours."
      />
      <QueryView
        query={history}
        isEmpty={(h) => h.length === 0}
        empty={
          <EmptyState
            title="No location history"
            hint="Locations appear here once the device reports them."
          />
        }
      >
        {(pts) => (
          <div className="space-y-6">
            <MapView height={380} path={pts} selectedId={sel} onSelect={setSel} />
            <Panel title={`${pts.length} points`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Place</TableHead>
                    <TableHead>Coordinates</TableHead>
                    <TableHead className="text-right">Accuracy</TableHead>
                    <TableHead className="text-right">Speed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pts.map((p) => (
                    <TableRow
                      key={p.id}
                      onClick={() => setSel(p.id)}
                      className={cn("cursor-pointer", sel === p.id && "bg-accent")}
                    >
                      <TableCell className="whitespace-nowrap">
                        {new Date(p.recordedAt).toLocaleString()}
                      </TableCell>
                      <TableCell>{p.label}</TableCell>
                      <TableCell className="font-mono text-xs">
                        {fmtCoord(p.lat)}, {fmtCoord(p.lng)}
                      </TableCell>
                      <TableCell className="text-right">
                        {p.accuracyM === null ? "—" : `± ${p.accuracyM} m`}
                      </TableCell>
                      <TableCell className="text-right">{p.speedKmh} km/h</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Panel>
          </div>
        )}
      </QueryView>
    </>
  );
}
