import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Lock, LockOpen, ShieldAlert, ShieldCheck, Siren, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { commandsQuery, devicesQuery, securityQuery } from "@/lib/data/queries";
import { dataSource } from "@/lib/data/source";
import type { CommandType } from "@/lib/data/types";
import { pageHead } from "@/lib/seo";
import { timeAgo } from "@/lib/format";
import { PageHeader, Panel, SeverityBadge, StatCard } from "@/components/app/bits";
import { EmptyState, QueryView } from "@/components/app/states";
import { useCurrentDevice } from "@/components/app/use-device";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { FeatureGate } from "@/components/app/plan";

export const Route = createFileRoute("/security")({
  head: () => pageHead("Security Centre", "Security events and remote actions for your devices."),
  component: () => (
    <FeatureGate need="standard">
      <Security />
    </FeatureGate>
  ),
});

const commandLabel: Record<CommandType, string> = {
  ring: "Play sound",
  lock: "Lock device",
  unlock: "Unlock device",
};
const statusTone = {
  pending: "text-muted-foreground",
  delivered: "text-info",
  done: "text-success",
  failed: "text-destructive",
} as const;

function Security() {
  const qc = useQueryClient();
  const q = useQuery(securityQuery);
  const devices = useQuery(devicesQuery);
  const { device, deviceId } = useCurrentDevice();
  const cmds = useQuery(commandsQuery(deviceId));
  const name = (id: string) => devices.data?.find((d) => d.id === id)?.name ?? "Removed device";
  const open = q.data?.filter((e) => !e.resolved) ?? [];

  const send = useMutation({
    mutationFn: (c: CommandType) => dataSource.sendCommand(deviceId, c),
    onSuccess: (_d, c) => {
      toast.success(`${commandLabel[c]} queued. The phone runs it at its next check-in.`);
      void qc.invalidateQueries({ queryKey: ["commands", deviceId] });
    },
    onError: (e) => toast.error(e.message),
  });
  const lost = useMutation({
    mutationFn: (v: boolean) => dataSource.updateDevice(deviceId, { lostMode: v }),
    onSuccess: (_d, v) => {
      toast.success(v ? "Lost mode on: the phone reports every minute." : "Lost mode off.");
      void qc.invalidateQueries({ queryKey: ["devices"] });
    },
    onError: (e) => toast.error(e.message),
  });
  const resolve = useMutation({
    mutationFn: (id: string) => dataSource.resolveSecurityEvent(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["security"] }),
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <PageHeader title="Security Centre" description="Alerts and remote actions." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Open alerts"
          tone={open.length ? "destructive" : "success"}
          icon={<ShieldAlert className="h-4 w-4" />}
          value={q.isPending ? "—" : open.length}
        />
        <StatCard
          label="Critical"
          tone="warning"
          icon={<ShieldAlert className="h-4 w-4" />}
          value={q.isPending ? "—" : open.filter((e) => e.severity === "critical").length}
        />
        <StatCard
          label="Lost mode"
          tone={device?.lostMode ? "destructive" : "success"}
          icon={<Siren className="h-4 w-4" />}
          value={device ? (device.lostMode ? "On" : "Off") : "—"}
          sub={device?.name}
        />
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Security events" className="xl:col-span-2">
          <QueryView
            query={q}
            isEmpty={(e) => e.length === 0}
            empty={
              <EmptyState
                icon={<ShieldCheck className="h-5 w-5" />}
                title="All clear"
                hint="No security events recorded."
              />
            }
          >
            {(events) => (
              <ul className="divide-y divide-border">
                {events.map((e) => (
                  <li
                    key={e.id}
                    className={cn(
                      "grid grid-cols-[minmax(0,1fr)_auto] gap-4 py-3",
                      e.resolved && "opacity-60",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="font-medium">{e.title}</p>
                      <p className="text-sm text-muted-foreground">{e.description}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {name(e.deviceId)} · {timeAgo(e.occurredAt)}
                        {e.resolved && " · Resolved"}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <SeverityBadge severity={e.severity} />
                      {!e.resolved && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs"
                          onClick={() => resolve.mutate(e.id)}
                        >
                          <Check className="mr-1 h-3 w-3" />
                          Resolve
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </QueryView>
        </Panel>
        <Panel title={`Remote actions${device ? ` · ${device.name}` : ""}`}>
          {!device ? (
            <EmptyState title="No device selected" />
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between rounded-lg border border-border p-3">
                <Label htmlFor="lost" className="text-sm">
                  Lost mode
                  <span className="block text-xs font-normal text-muted-foreground">
                    Report location every minute
                  </span>
                </Label>
                <Switch
                  id="lost"
                  checked={device.lostMode}
                  disabled={lost.isPending}
                  onCheckedChange={(v) => lost.mutate(v)}
                />
              </div>
              <div className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  disabled={send.isPending}
                  onClick={() => send.mutate("lock")}
                >
                  <Lock className="mr-2 h-4 w-4" />
                  Lock device
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  disabled={send.isPending}
                  onClick={() => send.mutate("unlock")}
                >
                  <LockOpen className="mr-2 h-4 w-4" />
                  Unlock device
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  disabled={send.isPending}
                  onClick={() => send.mutate("ring")}
                >
                  <Volume2 className="mr-2 h-4 w-4" />
                  Play sound
                </Button>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Commands run at the phone's next check-in (
                {device.lostMode
                  ? "within a minute"
                  : `within ${Math.round(device.reportIntervalS / 60)} min`}
                ). Unlock lifts a remote lock only; the bedtime lock still needs a code from your
                PC.
              </p>
              <h3 className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Recent commands
              </h3>
              {cmds.data?.length ? (
                <ul className="space-y-1 text-sm">
                  {cmds.data.map((c) => (
                    <li key={c.id} className="flex justify-between gap-2">
                      <span>{commandLabel[c.command]}</span>
                      <span className="text-xs">
                        <span className={cn("capitalize", statusTone[c.status])}>{c.status}</span> ·{" "}
                        {timeAgo(c.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">None yet.</p>
              )}
            </>
          )}
        </Panel>
      </div>
    </>
  );
}
