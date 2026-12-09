import { createFileRoute } from "@tanstack/react-router";
import { Database, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { pageHead } from "@/lib/seo";
import { dataSource } from "@/lib/data/source";
import { KV, PageHeader, Panel } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/settings")({
  head: () => pageHead("Settings", "Account, alerts and data settings."),
  component: Settings,
});

function Settings() {
  return (
    <>
      <PageHeader title="Settings" description="Owner account, alerts and data." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Owner profile">
          <div className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="name">Display name</Label><Input id="name" defaultValue="Device Owner" /></div>
            <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" type="email" placeholder="you@example.com" /></div>
            <Button onClick={() => toast.success("Saved locally for this session.")}>Save</Button>
          </div>
        </Panel>
        <Panel title="Alerts">
          {[["Low battery (below 20%)", true], ["Device goes offline", true], ["Geofence enter / exit", true], ["Security events", true], ["Weekly report email", false]].map(([l, v]) => (
            <div key={String(l)} className="flex items-center justify-between border-b border-border py-3 last:border-0">
              <Label htmlFor={String(l)}>{l}</Label><Switch id={String(l)} defaultChecked={Boolean(v)} />
            </div>
          ))}
        </Panel>
        <Panel title={<span className="flex items-center gap-2"><Database className="h-4 w-4" />Data source</span>}>
          <KV k="Mode" v={dataSource.kind === "demo" ? "Demo data (synthetic)" : "Lovable Cloud"} />
          <KV k="Location retention" v="30 days" />
          <KV k="Access" v="Single owner" />
          <p className="mt-3 text-xs text-muted-foreground">All locations shown are sample data until a real device is paired and the backend is connected.</p>
        </Panel>
        <Panel title={<span className="flex items-center gap-2"><KeyRound className="h-4 w-4" />Security</span>}>
          <KV k="Sign-in" v="Not configured yet" />
          <KV k="Two-factor" v="Planned" />
        </Panel>
      </div>
    </>
  );
}
