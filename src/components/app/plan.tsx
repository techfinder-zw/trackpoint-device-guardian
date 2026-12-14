import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Lock, Sparkles } from "lucide-react";
import { planQuery } from "@/lib/data/queries";
import { access, allows, PLAN_LABEL, type Access, type AccessLevel } from "@/lib/plan";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** The owner's resolved access, plus loading flag. */
export function useAccess(): Access & { isPending: boolean } {
  const q = useQuery(planQuery);
  return { ...access(q.data), isPending: q.isPending };
}

const NEED_LABEL: Record<AccessLevel, string> = {
  basic: "Free",
  standard: "Standard",
  advanced: "Advanced",
};

/** Locked panel shown in place of a feature the current plan doesn't include. */
export function UpgradeCard({
  need,
  expired,
  title,
  blurb,
}: {
  need: AccessLevel;
  expired?: boolean | undefined;
  title?: string | undefined;
  blurb?: string | undefined;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-primary/40 bg-primary/5 px-6 py-14 text-center">
      <div className="mb-3 rounded-full bg-primary/15 p-3 text-primary">
        <Lock className="h-5 w-5" />
      </div>
      <p className="text-base font-semibold">{title ?? `${NEED_LABEL[need]} plan feature`}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {blurb ??
          (expired
            ? "Your free trial has ended. Choose a plan to keep using this."
            : `This is part of the ${NEED_LABEL[need]} plan. Upgrade to unlock it.`)}
      </p>
      <Button asChild size="sm" className="mt-5">
        <Link to="/plans">
          <Sparkles className="mr-2 h-4 w-4" />
          {expired ? "Choose a plan" : "View plans"}
        </Link>
      </Button>
    </div>
  );
}

/** Renders children only if the plan allows `need`; otherwise an upgrade card. */
export function FeatureGate({
  need,
  title,
  blurb,
  children,
}: {
  need: AccessLevel;
  title?: string;
  blurb?: string;
  children: ReactNode;
}) {
  const a = useAccess();
  if (a.isPending) return <Skeleton className="h-64 w-full bg-muted" />;
  if (allows(a.level, need)) return <>{children}</>;
  return <UpgradeCard need={need} expired={a.expired} title={title} blurb={blurb} />;
}

/** Small pill showing the current plan (and trial countdown). */
export function PlanBadge({ className }: { className?: string }) {
  const a = useAccess();
  if (a.isPending) return null;
  const onTrial = a.plan === "free_trial" && a.trialDaysLeft !== null && a.trialDaysLeft > 0;
  const label = onTrial
    ? `Trial · ${a.trialDaysLeft}d left`
    : a.expired
      ? "Trial ended"
      : PLAN_LABEL[a.plan];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        a.expired
          ? "border-warning/40 bg-warning/10 text-warning"
          : "border-primary/40 bg-primary/10 text-primary",
        className,
      )}
    >
      <Sparkles className="h-3 w-3" />
      {label}
    </span>
  );
}
