import "server-only";
import { getPlan, type PlanKey } from "@/lib/config/plans";

/** Resolve whether a plan may use a feature. */
export function can(plan: PlanKey, feature: keyof ReturnType<typeof getPlan>["features"]) {
  return getPlan(plan).features[feature];
}

/** -1 means unlimited. Returns true when `count` is within the plan's limit for `key`. */
export function withinLimit(plan: PlanKey, key: keyof ReturnType<typeof getPlan>["limits"], count: number) {
  const lim = getPlan(plan).limits[key];
  return lim === -1 || count < lim;
}

export const currentPeriod = () => new Date().toISOString().slice(0, 7); // YYYY-MM
