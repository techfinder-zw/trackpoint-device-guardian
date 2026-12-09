import { createFileRoute } from "@tanstack/react-router";
import { Database, KeyRound, LogOut, Smartphone } from "lucide-react";
import { pageHead } from "@/lib/seo";
import { supabaseUrl } from "@/lib/supabase";
import { KV, PageHeader, Panel } from "@/components/app/bits";
import { useAuth } from "@/components/app/auth-gate";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/settings")({
  head: () => pageHead("Settings", "Account and data settings."),
  component: Settings,
});

function Settings() {
  const { email, signOut } = useAuth();
  let host = "—";
  try {
    host = new URL(supabaseUrl).host;
  } catch {
    /* not configured */
  }
  return (
    <>
      <PageHeader title="Settings" description="Owner account and data." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel
          title={
            <span className="flex items-center gap-2">
              <KeyRound className="h-4 w-4" />
              Owner account
            </span>
          }
        >
          <KV k="Signed in as" v={email ?? "—"} />
          <KV k="Access" v="Single owner (row-level security)" />
          <Button variant="outline" className="mt-4" onClick={() => void signOut()}>
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </Button>
        </Panel>
        <Panel
          title={
            <span className="flex items-center gap-2">
              <Database className="h-4 w-4" />
              Data
            </span>
          }
        >
          <KV k="Backend" v="Lovable Cloud" />
          <KV k="Project" v={<span className="font-mono text-xs">{host}</span>} />
          <KV k="Location retention" v="30 days" />
          <p className="mt-3 text-xs text-muted-foreground">
            Locations, battery and health readings older than 30 days are deleted automatically.
          </p>
        </Panel>
        <Panel
          title={
            <span className="flex items-center gap-2">
              <Smartphone className="h-4 w-4" />
              How phones report
            </span>
          }
          className="xl:col-span-2"
        >
          <p className="text-sm text-muted-foreground">
            Each phone runs Night Lock with its own pairing token (Devices → Add device). It checks
            in on its report interval, or every minute in lost mode, sending location, battery,
            network and SIM state. Locations taken while offline are queued and uploaded at the next
            check-in. Alerts are raised for SIM changes, geofence enter/exit, low battery and wrong
            unlock codes.
          </p>
        </Panel>
      </div>
    </>
  );
}
