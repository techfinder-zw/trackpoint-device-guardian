import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, KeyRound, Plus, Smartphone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { devicesQuery } from "@/lib/data/queries";
import { dataSource } from "@/lib/data/source";
import type { Device } from "@/lib/data/types";
import { pageHead } from "@/lib/seo";
import { timeAgo } from "@/lib/format";
import { useSelectedDevice } from "@/components/app/device-context";
import { Battery, KV, LostModeBadge, PageHeader, StatusBadge } from "@/components/app/bits";
import { EmptyState, QueryView } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/devices")({
  head: () => pageHead("Devices", "Manage the Android devices linked to your account."),
  component: Devices,
});

const INTERVALS = [
  { s: 300, label: "Every 5 min" },
  { s: 900, label: "Every 15 min" },
  { s: 1800, label: "Every 30 min" },
  { s: 3600, label: "Every hour" },
];

function Devices() {
  const q = useQuery(devicesQuery);
  const { deviceId, setDeviceId } = useSelectedDevice();
  const [adding, setAdding] = useState(false);
  const [token, setToken] = useState<{ name: string; token: string } | null>(null);

  return (
    <>
      <PageHeader
        title="Devices"
        description="Android phones that report to this dashboard."
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add device
          </Button>
        }
      />
      <QueryView
        query={q}
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState
            icon={<Smartphone className="h-5 w-5" />}
            title="No devices yet"
            hint="Add a device to get its pairing token, then load the token into Night Lock on the phone."
          />
        }
      >
        {(list) => (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.map((d) => (
              <DeviceCard
                key={d.id}
                d={d}
                selected={d.id === deviceId}
                onSelect={() => setDeviceId(d.id)}
                onToken={(t) => setToken({ name: d.name, token: t })}
              />
            ))}
          </div>
        )}
      </QueryView>
      <AddDeviceDialog
        open={adding}
        onOpenChange={setAdding}
        onCreated={(name, t, id) => {
          setToken({ name, token: t });
          setDeviceId(id);
        }}
      />
      <TokenDialog value={token} onClose={() => setToken(null)} />
    </>
  );
}

function DeviceCard({
  d,
  selected,
  onSelect,
  onToken,
}: {
  d: Device;
  selected: boolean;
  onSelect: () => void;
  onToken: (t: string) => void;
}) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["devices"] });
  const update = useMutation({
    mutationFn: (patch: Parameters<typeof dataSource.updateDevice>[1]) =>
      dataSource.updateDevice(d.id, patch),
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const rotate = useMutation({
    mutationFn: () => dataSource.rotateDeviceToken(d.id),
    onSuccess: (t) => {
      onToken(t);
      toast.success("New token issued. The old one no longer works.");
    },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: () => dataSource.deleteDevice(d.id),
    onSuccess: () => {
      toast.success(`${d.name} removed`);
      void refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div
      className={cn(
        "rounded-xl border bg-card p-5",
        selected ? "border-primary/60" : "border-border",
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="rounded-lg bg-muted p-2.5">
            <Smartphone className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{d.name}</p>
            <p className="truncate text-xs text-muted-foreground">{d.model}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <StatusBadge status={d.status} />
          {d.lostMode && <LostModeBadge />}
        </div>
      </div>
      <KV k="Battery" v={<Battery pct={d.batteryPercent} charging={d.isCharging} />} />
      <KV k="Connectivity" v={<span className="capitalize">{d.connectivity ?? "—"}</span>} />
      <KV k="Android" v={d.androidVersion} />
      <KV k="App version" v={d.appVersion} />
      <KV k="Last check-in" v={timeAgo(d.lastSyncAt)} />
      <div className="flex items-center justify-between gap-4 border-b border-border py-2.5 text-sm">
        <Label htmlFor={`lost-${d.id}`} className="text-muted-foreground">
          Lost mode (report every minute)
        </Label>
        <Switch
          id={`lost-${d.id}`}
          checked={d.lostMode}
          disabled={update.isPending}
          onCheckedChange={(v) => update.mutate({ lostMode: v })}
        />
      </div>
      <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
        <span className="text-muted-foreground">Report interval</span>
        <Select
          value={String(d.reportIntervalS)}
          onValueChange={(v) => update.mutate({ reportIntervalS: Number(v) })}
        >
          <SelectTrigger className="h-8 w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {INTERVALS.map((i) => (
              <SelectItem key={i.s} value={String(i.s)}>
                {i.label}
              </SelectItem>
            ))}
            {!INTERVALS.some((i) => i.s === d.reportIntervalS) && (
              <SelectItem value={String(d.reportIntervalS)}>{d.reportIntervalS}s</SelectItem>
            )}
          </SelectContent>
        </Select>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={selected ? "secondary" : "outline"}
          onClick={onSelect}
          disabled={selected}
        >
          {selected ? "Selected" : "Select"}
        </Button>
        <Button size="sm" variant="ghost" asChild>
          <Link to="/live" onClick={onSelect}>
            Track
          </Link>
        </Button>
        <div className="flex-1" />
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              title="Issue a new pairing token"
              disabled={rotate.isPending}
            >
              <KeyRound className="h-4 w-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset the token for {d.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                The phone's current token stops working immediately, so it stops reporting its
                location until you paste the new token into Night Lock (that needs a SETTINGS code
                from your PC). Only do this if you think the token has leaked.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => rotate.mutate()}
              >
                Reset token
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="ghost" title="Remove device">
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {d.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                This deletes the device and all of its locations, events and health data. The
                phone's token stops working.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => remove.mutate()}
              >
                Remove
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

function AddDeviceDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreated: (name: string, token: string, id: string) => void;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const create = useMutation({
    mutationFn: () => dataSource.registerDevice(name.trim()),
    onSuccess: ({ token, deviceId }) => {
      void qc.invalidateQueries({ queryKey: ["devices"] });
      onOpenChange(false);
      onCreated(name.trim(), token, deviceId);
      setName("");
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a device</DialogTitle>
          <DialogDescription>
            You'll get a pairing token to load into Night Lock on the phone.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) create.mutate();
          }}
          className="space-y-2"
        >
          <Label htmlFor="dev-name">Name</Label>
          <Input
            id="dev-name"
            placeholder="e.g. My phone"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
          <DialogFooter className="pt-4">
            <Button type="submit" disabled={!name.trim() || create.isPending}>
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TokenDialog({
  value,
  onClose,
}: {
  value: { name: string; token: string } | null;
  onClose: () => void;
}) {
  const copy = (s: string) => {
    void navigator.clipboard.writeText(s).then(() => toast.success("Copied"));
  };
  return (
    <Dialog
      open={value !== null}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Connect {value?.name}</DialogTitle>
          <DialogDescription>
            In Night Lock, open <b>Anti-theft</b> and tap <b>Scan QR code</b>, then point the phone
            at this code. It's shown once: only a hash is kept, so if you close this before
            scanning, reset the token from the device card.
          </DialogDescription>
        </DialogHeader>
        {value && (
          <div className="flex flex-col items-center gap-4">
            {/* White quiet zone so phone cameras read it reliably on the dark theme. */}
            <div className="rounded-xl bg-white p-4">
              <QRCodeSVG value={value.token} size={232} level="M" marginSize={0} />
            </div>
            <details className="w-full text-sm text-muted-foreground">
              <summary className="cursor-pointer select-none">Can't scan? Copy the token</summary>
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-muted p-3 font-mono text-xs break-all text-foreground">
                <span className="flex-1">{value.token}</span>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Copy token"
                  onClick={() => copy(value.token)}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="mt-2 text-xs">
                Paste it in Night Lock under Anti-theft › Connect with device token.
              </p>
            </details>
          </div>
        )}
        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
