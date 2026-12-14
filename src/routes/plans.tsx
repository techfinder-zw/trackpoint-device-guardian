import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { dataSource } from "@/lib/data/source";
import { PLAN_LABEL, type Plan } from "@/lib/plan";
import { pageHead } from "@/lib/seo";
import { PageHeader } from "@/components/app/bits";
import { useAccess, PlanBadge } from "@/components/app/plan";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/plans")({
  head: () => pageHead("Plans", "Choose a SeeBeyond plan for your devices."),
  component: Plans,
});

const TIERS: {
  plan: Plan;
  tagline: string;
  price: string;
  features: string[];
  highlight?: boolean;
}[] = [
  {
    plan: "free_trial",
    tagline: "Try everything, free for 14 days.",
    price: "Free",
    features: [
      "Full Advanced access for 14 days",
      "All of your devices",
      "No card required",
      "Locks when the trial ends",
    ],
  },
  {
    plan: "standard",
    tagline: "Locate, recover and secure.",
    price: "US$2.50 / mo",
    features: [
      "Live location & history",
      "Geofences & alerts",
      "Remote lock, siren & wipe",
      "Security event alerts",
    ],
  },
  {
    plan: "advanced",
    tagline: "Everything, plus full monitoring.",
    price: "US$5 / device / mo",
    highlight: true,
    features: [
      "Everything in Standard",
      "Installed apps",
      "Data usage",
      "Websites & screen time",
      "Real-time activity",
    ],
  },
];

function Plans() {
  const qc = useQueryClient();
  const a = useAccess();
  const choose = useMutation({
    mutationFn: (p: Plan) => dataSource.setPlan(p),
    onSuccess: (_d, p) => {
      toast.success(
        p === "free_trial"
          ? "Free trial started — 14 days of full access."
          : `Switched to the ${PLAN_LABEL[p]} plan.`,
      );
      void qc.invalidateQueries({ queryKey: ["plan"] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <PageHeader
        title="Plans"
        description="Pick the plan that fits. Upgrade or downgrade any time."
        actions={<PlanBadge />}
      />
      {a.expired && (
        <div className="mb-6 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-warning">
          Your free trial has ended. Choose Standard or Advanced to keep locating, recovering and
          monitoring your devices.
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-3">
        {TIERS.map((t) => {
          const current = a.plan === t.plan;
          return (
            <section
              key={t.plan}
              className={cn(
                "flex flex-col rounded-2xl border bg-card p-6",
                t.highlight ? "border-primary/50 ring-1 ring-primary/30" : "border-border",
              )}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">{PLAN_LABEL[t.plan]}</h2>
                {t.highlight && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                    <Sparkles className="h-3 w-3" /> Most features
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{t.tagline}</p>
              <p className="mt-4 text-2xl font-semibold">{t.price}</p>
              <ul className="mt-5 flex-1 space-y-2.5">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button
                className="mt-6"
                variant={current ? "outline" : t.highlight ? "default" : "secondary"}
                disabled={current || choose.isPending}
                onClick={() => choose.mutate(t.plan)}
              >
                {current
                  ? "Current plan"
                  : t.plan === "free_trial"
                    ? "Start free trial"
                    : `Choose ${PLAN_LABEL[t.plan]}`}
              </Button>
            </section>
          );
        })}
      </div>
      <p className="mt-6 text-xs text-muted-foreground">
        Billing is handled separately — selecting a plan here sets your access while payment is
        arranged. Advanced monitoring applies to devices you own or manage, with the device holder's
        knowledge.
      </p>
    </>
  );
}
