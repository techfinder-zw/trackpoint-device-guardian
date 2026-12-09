import type { ReactNode } from "react";
import {
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  BatteryWarning,
} from "lucide-react";
import type { DeviceStatus, Severity } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const statusColor: Record<DeviceStatus, string> = {
  online: "bg-success",
  idle: "bg-warning",
  offline: "bg-muted-foreground",
};

export function StatusDot({ status, className }: { status: DeviceStatus; className?: string }) {
  return (
    <span
      className={cn("relative inline-flex h-2.5 w-2.5 shrink-0", className)}
      aria-label={status}
    >
      {status === "online" && (
        <span
          className={cn("absolute inset-0 rounded-full animate-ping-soft", statusColor[status])}
        />
      )}
      <span className={cn("relative h-2.5 w-2.5 rounded-full", statusColor[status])} />
    </span>
  );
}

export function StatusBadge({ status }: { status: DeviceStatus }) {
  const tone =
    status === "online"
      ? "text-success bg-success/10 border-success/20"
      : status === "idle"
        ? "text-warning bg-warning/10 border-warning/20"
        : "text-muted-foreground bg-muted border-border";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium capitalize",
        tone,
      )}
    >
      <StatusDot status={status} className="h-2 w-2 [&>span]:h-2 [&>span]:w-2" />
      {status}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const tone =
    severity === "critical"
      ? "text-destructive bg-destructive/10 border-destructive/25"
      : severity === "warning"
        ? "text-warning bg-warning/10 border-warning/25"
        : "text-info bg-info/10 border-info/25";
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2 py-0.5 text-xs font-medium capitalize",
        tone,
      )}
    >
      {severity}
    </span>
  );
}

export function LostModeBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-destructive">
      Lost mode
    </span>
  );
}

export function Battery({ pct, charging }: { pct: number | null; charging?: boolean }) {
  if (pct === null)
    return (
      <span className="inline-flex items-center gap-1 font-mono text-sm text-muted-foreground">
        <BatteryWarning className="h-4 w-4" />—
      </span>
    );
  const Icon = charging
    ? BatteryCharging
    : pct > 70
      ? BatteryFull
      : pct > 25
        ? BatteryMedium
        : BatteryLow;
  const tone = pct <= 15 ? "text-destructive" : pct <= 35 ? "text-warning" : "text-success";
  return (
    <span className={cn("inline-flex items-center gap-1 font-mono text-sm", tone)}>
      <Icon className="h-4 w-4" />
      {pct}%
    </span>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-border bg-card p-5", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-sm font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon,
  tone = "primary",
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon: ReactNode;
  tone?: "primary" | "success" | "warning" | "destructive" | "info";
}) {
  const toneCls = {
    primary: "text-primary bg-primary/10",
    success: "text-success bg-success/10",
    warning: "text-warning bg-warning/10",
    destructive: "text-destructive bg-destructive/10",
    info: "text-info bg-info/10",
  }[tone];
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
        <span className={cn("rounded-lg p-2", toneCls)}>{icon}</span>
      </div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function KV({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-2.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="min-w-0 truncate text-right font-medium">{v}</span>
    </div>
  );
}

/** Formats a possibly-missing number with a unit, e.g. fmtVal(31.2, "°C"). */
export const fmtVal = (v: number | null | undefined, unit = "", digits = 0) =>
  v === null || v === undefined ? "—" : `${v.toFixed(digits)}${unit}`;
