import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Users } from "lucide-react";
import { getAccount, getAccountPlan } from "@/lib/auth";
import { getMyTeam } from "@/lib/workspace-reads";
import { supabaseConfigured } from "@/lib/supabase/server";
import { TeamManager } from "@/components/workspace/TeamManager";
import { Upsell } from "@/components/workspace/Upsell";

export const metadata: Metadata = { title: "Team — VolleyRatings", robots: { index: false } };

export default async function TeamPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  if (!supabaseConfigured()) redirect("/");
  const account = await getAccount();
  if (!account) redirect("/login");
  const plan = await getAccountPlan();
  const team = await getMyTeam();

  return (
    <div className="mx-auto max-w-content px-4 py-8 sm:px-6">
      <div className="mb-5">
        <div className="flex items-center gap-2 text-sm text-volt"><Users className="h-4 w-4" /> <span className="font-semibold">Team</span></div>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Your team</h1>
        <p className="mt-1 text-muted">Add scouts, assign roles, and share shortlists across your club.</p>
      </div>
      {!plan.features.sharedShortlists && !team ? (
        <Upsell feature="Team seats" tier="Club" />
      ) : (
        <TeamManager team={team} />
      )}
    </div>
  );
}
