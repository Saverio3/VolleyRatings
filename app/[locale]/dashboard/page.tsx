import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAccount, getAccountPlan } from "@/lib/auth";
import { getShortlist, getSavedSearches, getShadowTeams } from "@/lib/workspace-reads";
import { supabaseConfigured } from "@/lib/supabase/server";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { Scale, Users, Sparkles, LayoutGrid, Lock, Bookmark, ArrowRight } from "lucide-react";

export const metadata: Metadata = { title: "Dashboard — VolleyRatings", robots: { index: false } };

export default async function DashboardPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  if (!supabaseConfigured()) redirect("/");
  const account = await getAccount();
  if (!account) redirect("/login");
  const plan = await getAccountPlan();

  const [shortlist, searches, shadowTeams] = await Promise.all([getShortlist(), getSavedSearches(), getShadowTeams()]);

  const tools = [
    { href: "/compare", icon: Scale, title: "Compare", desc: "Overlay players side by side", locked: false },
    { href: "/dashboard/smart-search", icon: Sparkles, title: "Smart search", desc: "Describe the player you need", locked: !plan.features.aiSearch },
    { href: "/dashboard/shadow-team", icon: LayoutGrid, title: "Shadow team", desc: "Build a target XII by position", locked: !plan.features.shadowTeam },
    { href: "/dashboard/squad-gap", icon: Users, title: "Squad gap analysis", desc: "Find where your squad is weakest", locked: !plan.features.squadGapAnalysis },
  ];

  return (
    <div className="mx-auto max-w-wide px-4 py-10 sm:px-6">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">
            {account.fullName ? `Welcome, ${account.fullName.split(" ")[0]}` : "Your workspace"}
          </h1>
          <p className="mt-1 text-muted">Your shortlists, searches and scouting tools.</p>
        </div>
        <span className="chip text-volt">{plan.name} plan</span>
      </header>

      {/* tools */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tools.map((tool) => (
          <Link key={tool.href} href={tool.locked ? "/pricing" : (tool.href as any)}
            className="card-elevated hover-lift group relative flex flex-col gap-2 rounded-2xl p-5">
            <tool.icon className="h-6 w-6 text-volt" />
            <div className="font-display font-semibold">{tool.title}</div>
            <div className="text-sm text-muted">{tool.desc}</div>
            {tool.locked && <span className="absolute right-4 top-4 inline-flex items-center gap-1 text-xs text-amber"><Lock className="h-3 w-3" /> Pro</span>}
          </Link>
        ))}
      </div>

      {/* saved players */}
      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold"><Bookmark className="h-5 w-5 text-volt" /> Saved players</h2>
          <Link href="/players" className="inline-flex items-center gap-1 text-sm text-muted hover:text-volt">Browse <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
        {shortlist.length === 0 ? (
          <div className="card-elevated rounded-2xl px-6 py-12 text-center text-muted">
            No saved players yet. Hit the bookmark on any player to build your shortlist.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shortlist.map((p) => <PlayerCard key={p.slug} player={p} />)}
          </div>
        )}
      </section>

      {/* saved searches */}
      <section className="mt-10">
        <h2 className="mb-4 font-display text-xl font-bold">Saved searches</h2>
        {searches.length === 0 ? (
          <div className="card-elevated rounded-2xl px-6 py-8 text-center text-sm text-muted">
            Save a search from the player database to track new matches.
          </div>
        ) : (
          <div className="grid gap-2">
            {searches.map((s) => {
              const qs = new URLSearchParams(s.query ?? {}).toString();
              return (
                <Link key={s.id} href={`/players?${qs}` as any} className="card-elevated hover-lift flex items-center justify-between rounded-xl px-4 py-3 text-sm">
                  <span className="font-medium">{s.name}</span>
                  <span className="text-muted">{s.alert ? "Alerts on" : "Run"} →</span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {shadowTeams.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 font-display text-xl font-bold">Shadow teams</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {shadowTeams.map((s) => (
              <Link key={s.id} href={`/dashboard/shadow-team?id=${s.id}` as any} className="card-elevated hover-lift flex items-center justify-between rounded-xl px-4 py-3 text-sm">
                <span className="font-medium">{s.name}</span><span className="text-muted">{s.formation} →</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
