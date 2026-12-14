// Subscription tiers for TrackPoint / SeeBeyond.
//  Tier 1 "Free trial"  -> full (advanced) access for a limited window, then locks.
//  Tier 2 "Standard"    -> locate, history, geofences, security remote actions.
//  Tier 3 "Advanced"    -> everything in Standard + the monitoring suite
//                          (installed apps, data usage, websites, real-time).
// Billing is not wired yet; the owner selects a plan in /plans and gating follows.

export type Plan = "free_trial" | "standard" | "advanced";

export interface OwnerPlan {
  plan: Plan;
  trialEndsAt: string | null; // ISO; null = trial not started
  updatedAt: string | null;
}

/** Feature access levels, lowest to highest. */
export type AccessLevel = "basic" | "standard" | "advanced";

const RANK: Record<AccessLevel, number> = { basic: 0, standard: 1, advanced: 2 };

/** True if the holder's level satisfies the feature's required level. */
export function allows(level: AccessLevel, need: AccessLevel): boolean {
  return RANK[level] >= RANK[need];
}

export interface Access {
  level: AccessLevel;
  plan: Plan;
  /** Whole days left in the free trial, or null if not on a running trial. */
  trialDaysLeft: number | null;
  /** The free trial has run out and no paid plan is selected. */
  expired: boolean;
  /** Free plan selected but the trial has not been started yet. */
  needsTrial: boolean;
}

const DAY = 86_400_000;
export const TRIAL_DAYS = 14;

const DEFAULT: OwnerPlan = { plan: "free_trial", trialEndsAt: null, updatedAt: null };

/** Resolve what a plan actually unlocks right now. */
export function access(p: OwnerPlan | undefined | null): Access {
  const plan = p ?? DEFAULT;
  if (plan.plan === "advanced")
    return {
      level: "advanced",
      plan: "advanced",
      trialDaysLeft: null,
      expired: false,
      needsTrial: false,
    };
  if (plan.plan === "standard")
    return {
      level: "standard",
      plan: "standard",
      trialDaysLeft: null,
      expired: false,
      needsTrial: false,
    };

  // free_trial
  if (!plan.trialEndsAt)
    return {
      level: "basic",
      plan: "free_trial",
      trialDaysLeft: null,
      expired: false,
      needsTrial: true,
    };
  const ms = new Date(plan.trialEndsAt).getTime() - Date.now();
  if (ms > 0)
    return {
      level: "advanced",
      plan: "free_trial",
      trialDaysLeft: Math.max(1, Math.ceil(ms / DAY)),
      expired: false,
      needsTrial: false,
    };
  return { level: "basic", plan: "free_trial", trialDaysLeft: 0, expired: true, needsTrial: false };
}

export const PLAN_LABEL: Record<Plan, string> = {
  free_trial: "Free trial",
  standard: "Standard",
  advanced: "Advanced",
};
