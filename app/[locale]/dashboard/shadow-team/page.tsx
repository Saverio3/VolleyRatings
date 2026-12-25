import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LayoutGrid, Plus } from "lucide-react";
import { getAccount, getAccountPlan } from "@/lib/auth";
import { getShadowTeams } from "@/lib/workspace-reads";
import { supabaseConfigured } from "@/lib/supabase/server";
import { ScoutingBoard } from "@/components/workspace/ScoutingBoard";
import { Upsell } from "@/components/workspace/Upsell";

export const metadata: Metadata = { title: "Scouting Board — VolleyRatings", robots: { index: false } };

type SP = Record<string, string | string[] | undefined>;

export default async function ScoutingBoardPage({ params, searchParams }: { params: { locale: string }; searchParams: SP }) {
  setRequestLocale(params.locale);
  if (!supabaseConfigured()) redirect("/");
  const account = await getAccount();
  if (!account) redirect("/login");
  const plan = await getAccountPlan();

  const id = Array.isArray(searchParams.id) ? searchParams.id[0] : searchParams.id;
  const boards = plan.features.shadowTeam ? await getShadowTeams() : [];
  const current = id ? boards.find((b) => b.id === id) : null;

  return (
    <div className="mx-auto max-w-wide px-4 py-8 sm:px-6">
      <div className="mb-5">
        <div className="flex items-center gap-2 text-sm text-volt"><LayoutGrid className="h-4 w-4" /> <span className="font-semibold">Court View</span></div>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Scouting board</h1>
        <p className="mt-1 text-muted">Lay your squad and targets out by position, colour-code their status, and build shadow line-ups.</p>
      </div>

      {!plan.features.shadowTeam ? (
        <Upsell feature="Scouting board" tier="Pro" />
      ) : (
        <>
          {/* board switcher */}
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {boards.map((b) => (
              <Link key={b.id} href={`/dashboard/shadow-team?id=${b.id}`}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${b.id === id ? "bg-volt text-black" : "chip hover:text-volt"}`}>{b.name}</Link>
            ))}
            <Link href="/dashboard/shadow-team" className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-sm font-medium ${!id ? "bg-volt text-black" : "chip hover:text-volt"}`}><Plus className="h-3.5 w-3.5" /> New board</Link>
          </div>

          <ScoutingBoard key={id ?? "new"} boardId={current?.id} initialName={current?.name} initialSlots={current?.slots} />
        </>
      )}
    </div>
  );
}
