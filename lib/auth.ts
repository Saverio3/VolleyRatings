import "server-only";
import { cache } from "react";
import { createServerSupabase, supabaseConfigured } from "@/lib/supabase/server";
import { getPlan, type PlanKey } from "@/lib/config/plans";

export type Account = {
  id: string;
  email: string | null;
  fullName: string | null;
  locale: string;
  plan: PlanKey;
  planStatus: string;
  teamId: string | null;
  affiliatedClubId: string | null;
};

/** Current signed-in account (profile joined), or null. Cached per request. */
export const getAccount = cache(async (): Promise<Account | null> => {
  if (!supabaseConfigured()) return null;
  const sb = createServerSupabase();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data: p } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return {
    id: user.id,
    email: user.email ?? (p as any)?.email ?? null,
    fullName: (p as any)?.full_name ?? null,
    locale: (p as any)?.locale ?? "en",
    plan: ((p as any)?.plan ?? "free") as PlanKey,
    planStatus: (p as any)?.plan_status ?? "active",
    teamId: (p as any)?.team_id ?? null,
    affiliatedClubId: (p as any)?.affiliated_club_id ?? null,
  };
});

/** Resolved plan limits/features for the current account (defaults to Free). */
export async function getAccountPlan() {
  const acc = await getAccount();
  return getPlan(acc?.plan ?? "free");
}

export async function isAdmin(): Promise<boolean> {
  const acc = await getAccount();
  if (!acc?.email) return false;
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return admins.includes(acc.email.toLowerCase());
}
