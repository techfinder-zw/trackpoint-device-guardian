import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AppWindow, LayoutGrid, Package } from "lucide-react";
import { appsQuery } from "@/lib/data/queries";
import { pageHead } from "@/lib/seo";
import { timeAgo } from "@/lib/format";
import { PageHeader, Panel, StatCard } from "@/components/app/bits";
import { EmptyState, QueryView } from "@/components/app/states";
import { FeatureGate } from "@/components/app/plan";
import { useCurrentDevice } from "@/components/app/use-device";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/apps")({
  head: () => pageHead("Installed Apps", "Apps installed on your managed devices."),
  component: () => (
    <FeatureGate need="advanced">
      <Apps />
    </FeatureGate>
  ),
});

function Apps() {
  const { device, deviceId } = useCurrentDevice();
  const q = useQuery(appsQuery(deviceId));
  const apps = q.data ?? [];
  const user = apps.filter((a) => !a.system);
  const system = apps.filter((a) => a.system);

  return (
    <>
      <PageHeader
        title="Installed Apps"
        description={device ? `Apps on ${device.name}` : "Select a device to view its apps."}
      />
      {!device ? (
        <EmptyState title="No device selected" hint="Choose a device from the top bar." />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Total apps"
              icon={<LayoutGrid className="h-4 w-4" />}
              value={q.isPending ? "—" : apps.length}
            />
            <StatCard
              label="User apps"
              tone="info"
              icon={<AppWindow className="h-4 w-4" />}
              value={q.isPending ? "—" : user.length}
            />
            <StatCard
              label="System apps"
              tone="warning"
              icon={<Package className="h-4 w-4" />}
              value={q.isPending ? "—" : system.length}
            />
          </div>
          <Panel title="Applications">
            <QueryView
              query={q}
              isEmpty={(a) => a.length === 0}
              empty={
                <EmptyState
                  icon={<AppWindow className="h-5 w-5" />}
                  title="No app data yet"
                  hint="This device will report its installed apps once monitoring is live on it."
                />
              }
            >
              {(list) => (
                <ul className="divide-y divide-border">
                  {list.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{a.label}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {a.packageName}
                          {a.version ? ` · v${a.version}` : ""}
                          {a.installedAt ? ` · installed ${timeAgo(a.installedAt)}` : ""}
                        </p>
                      </div>
                      <Badge variant={a.system ? "secondary" : "outline"}>
                        {a.system ? "System" : "User"}
                      </Badge>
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
