import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownToLine, ArrowUpFromLine, Gauge } from "lucide-react";
import { dataUsageQuery } from "@/lib/data/queries";
import { pageHead } from "@/lib/seo";
import { PageHeader, Panel, StatCard } from "@/components/app/bits";
import { EmptyState, QueryView } from "@/components/app/states";
import { FeatureGate } from "@/components/app/plan";
import { useCurrentDevice } from "@/components/app/use-device";

export const Route = createFileRoute("/data-usage")({
  head: () => pageHead("Data Usage", "Per-app data usage on your managed devices."),
  component: () => (
    <FeatureGate need="advanced">
      <DataUsage />
    </FeatureGate>
  ),
});

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 100 || i === 0 ? 0 : 1)} ${units[i]}`;
}

function DataUsage() {
  const { device, deviceId } = useCurrentDevice();
  const q = useQuery(dataUsageQuery(deviceId));
  const rows = [...(q.data ?? [])].sort((a, b) => b.rxBytes + b.txBytes - (a.rxBytes + a.txBytes));
  const totalRx = rows.reduce((s, r) => s + r.rxBytes, 0);
  const totalTx = rows.reduce((s, r) => s + r.txBytes, 0);
  const max = rows[0] ? rows[0].rxBytes + rows[0].txBytes : 0;

  return (
    <>
      <PageHeader
        title="Data Usage"
        description={
          device
            ? `Mobile & Wi-Fi data on ${device.name}`
            : "Select a device to view its data usage."
        }
      />
      {!device ? (
        <EmptyState title="No device selected" hint="Choose a device from the top bar." />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Total used"
              icon={<Gauge className="h-4 w-4" />}
              value={q.isPending ? "—" : fmtBytes(totalRx + totalTx)}
            />
            <StatCard
              label="Download"
              tone="info"
              icon={<ArrowDownToLine className="h-4 w-4" />}
              value={q.isPending ? "—" : fmtBytes(totalRx)}
            />
            <StatCard
              label="Upload"
              tone="warning"
              icon={<ArrowUpFromLine className="h-4 w-4" />}
              value={q.isPending ? "—" : fmtBytes(totalTx)}
            />
          </div>
          <Panel title="By app">
            <QueryView
              query={q}
              isEmpty={(d) => d.length === 0}
              empty={
                <EmptyState
                  icon={<Gauge className="h-5 w-5" />}
                  title="No data-usage yet"
                  hint="This device will report per-app data once monitoring is live on it."
                />
              }
            >
              {() => (
                <ul className="space-y-3">
                  {rows.map((r) => {
                    const total = r.rxBytes + r.txBytes;
                    return (
                      <li key={r.id}>
                        <div className="mb-1 flex items-center justify-between gap-4 text-sm">
                          <span className="truncate font-medium">{r.label}</span>
                          <span className="shrink-0 text-muted-foreground">{fmtBytes(total)}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: max ? `${Math.max(3, (total / max) * 100)}%` : "0%" }}
                          />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          ↓ {fmtBytes(r.rxBytes)} · ↑ {fmtBytes(r.txBytes)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </QueryView>
          </Panel>
        </>
      )}
    </>
  );
}
