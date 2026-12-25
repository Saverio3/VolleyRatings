import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Bell } from "lucide-react";
import { getAccount } from "@/lib/auth";
import { getAlertsWithStatus } from "@/lib/workspace-reads";
import { getPlayer } from "@/lib/data";
import { supabaseConfigured } from "@/lib/supabase/server";
import { AlertsManager } from "@/components/workspace/AlertsManager";

export const metadata: Metadata = { title: "Alerts — VolleyRatings", robots: { index: false } };
type SP = Record<string, string | string[] | undefined>;

export default async function AlertsPage({ params, searchParams }: { params: { locale: string }; searchParams: SP }) {
  setRequestLocale(params.locale);
  if (!supabaseConfigured()) redirect("/");
  const account = await getAccount();
  if (!account) redirect("/login");

  const add = Array.isArray(searchParams.add) ? searchParams.add[0] : searchParams.add;
  const [alerts, prefillPlayer] = await Promise.all([getAlertsWithStatus(), add ? getPlayer(add) : Promise.resolve(null)]);
  const prefill = prefillPlayer ? { slug: prefillPlayer.slug, name: prefillPlayer.name, rating: prefillPlayer.rating } : null;

  return (
    <div className="mx-auto max-w-content px-4 py-8 sm:px-6">
      <div className="mb-5">
        <div className="flex items-center gap-2 text-sm text-volt"><Bell className="h-4 w-4" /> <span className="font-semibold">Alerts</span></div>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Player alerts</h1>
        <p className="mt-1 text-muted">Get notified when a player's rating crosses a threshold or changes. Status updates live here; a daily email digest can be enabled.</p>
      </div>
      <AlertsManager alerts={alerts} prefill={prefill} />
    </div>
  );
}
