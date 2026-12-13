import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getAccount, getAccountPlan } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase/server";
import { SmartSearch } from "@/components/workspace/SmartSearch";
import { Upsell } from "@/components/workspace/Upsell";

export const metadata: Metadata = { title: "Smart search — VolleyRatings", robots: { index: false } };

export default async function SmartSearchPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  if (!supabaseConfigured()) redirect("/");
  const account = await getAccount();
  if (!account) redirect("/login");
  const plan = await getAccountPlan();

  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Smart search</h1>
      <p className="mt-1 text-muted">Describe the player you're after in plain language.</p>
      <div className="mt-6">
        {plan.features.aiSearch ? <SmartSearch /> : <Upsell feature="Smart search" tier="Pro" />}
      </div>
    </div>
  );
}
