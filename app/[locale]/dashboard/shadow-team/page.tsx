import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getAccount, getAccountPlan } from "@/lib/auth";
import { getShadowTeams } from "@/lib/workspace-reads";
import { supabaseConfigured } from "@/lib/supabase/server";
import { ShadowTeamBuilder } from "@/components/workspace/ShadowTeamBuilder";
import { Upsell } from "@/components/workspace/Upsell";

export const metadata: Metadata = { title: "Shadow team — VolleyRatings", robots: { index: false } };

type SP = Record<string, string | string[] | undefined>;

export default async function ShadowTeamPage({ params, searchParams }: { params: { locale: string }; searchParams: SP }) {
  setRequestLocale(params.locale);
  if (!supabaseConfigured()) redirect("/");
  const account = await getAccount();
  if (!account) redirect("/login");
  const plan = await getAccountPlan();

  const id = Array.isArray(searchParams.id) ? searchParams.id[0] : searchParams.id;
  let initial: { name: string; slots: Record<string, any> } | null = null;
  if (id) {
    const teams = await getShadowTeams();
    const found = teams.find((s) => s.id === id);
    if (found) initial = { name: found.name, slots: found.slots ?? {} };
  }

  return (
    <div className="mx-auto max-w-wide px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Shadow team</h1>
      <p className="mt-1 text-muted">Build your ideal starting seven and track its average rating.</p>
      <div className="mt-6">
        {plan.features.shadowTeam
          ? <ShadowTeamBuilder initialName={initial?.name} initialSlots={initial?.slots} />
          : <Upsell feature="Shadow team" tier="Pro" />}
      </div>
    </div>
  );
}
