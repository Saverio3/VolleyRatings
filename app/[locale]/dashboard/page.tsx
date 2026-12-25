import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAccount, getAccountPlan } from "@/lib/auth";
import { getShortlist, getSavedSearches, getShadowTeams } from "@/lib/workspace-reads";
import { supabaseConfigured } from "@/lib/supabase/server";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { Scale, Users, Sparkles, LayoutGrid, Lock, Bookmark, ArrowRight, Target, Trophy, Plus, SlidersHorizontal, Bell } from "lucide-react";

export const metadata: Metadata = { title: "Dashboard — VolleyRatings", robots: { index: false } };

export default async function DashboardPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  if (!supabaseConfigured()) redirect("/");
  const account = await getAccount();
  if (!account) redirect("/login");
  const plan = await getAccountPlan();

  const [shortlist, searches, shadowTeams] = await Promise.all([getShortlist(), getSavedSearches(), getShadowTeams()]);

  const tools = [
    { href: "/scout", icon: Target, title: "Find a Player", desc: "Advanced filters, AI search & talent map", locked: !plan.features.advancedFilters, primary: true },
    { href: "/dashboard/shadow-team", icon: LayoutGrid, title: "Scouting board", desc: "Court view — build shadow line-ups", locked: !plan.features.shadowTeam, primary: true },
    { href: "/dashboard/smart-search", icon: Sparkles, title: "Smart search", desc: "Describe the player you need", locked: !plan.features.aiSearch },
    { href: "/compare", icon: Scale, title: "Compare", desc: "Overlay players side by side", locked: false },
    { href: "/dashboard/shortlists", icon: Bookmark, title: "Shortlists", desc: "Colour-coded lists with notes", locked: false },
    { href: "/dashboard/alerts", icon: Bell, title: "Alerts", desc: "Watch players for rating changes", locked: false },
    { href: "/dashboard/squad-gap", icon: Users, title: "Squad gap analysis", desc: "Find where a squad is weakest", locked: !plan.features.squadGapAnalysis },
    { href: "/dashboard/team", icon: Users, title: "Team", desc: "Seats, roles & shared shortlists", locked: !plan.features.sharedShortlists },
  ];

  const stats = [
    { label: "Saved players", value: shortlist.length, icon: Bookmark },
    { label: "Scouting boards", value: shadowTeams.length, icon: LayoutGrid },
    { label: "Saved searches", value: searches.length, icon: SlidersHorizontal },
  ];

  return (
    <div className="mx-auto max-w-wide px-4 py-8 sm:px-6">
      {/* hero */}
      <header className="card-elevated ring-gradient relative mb-8 overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-volt/10 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              {account.fullName ? `Welcome back, ${account.fullName.split(" ")[0]}` : "Your scouting workspace"}
            </h1>
            <p className="mt-1 text-muted">Find players, build boards and track your shortlists — all in one place.</p>
          </div>
          <span className="chip text-volt">{plan.name} plan</span>
        </div>
        <div className="relative mt-6 grid grid-cols-3 gap-3 sm:max-w-md">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-line bg-surface/60 p-3">
              <div className="flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-wide text-muted"><s.icon className="h-3.5 w-3.5" /> {s.label}</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums">{s.value}</div>
            </div>
          ))}
        </div>
      </header>

      {/* tools */}
      <h2 className="mb-4 font-display text-xl font-bold">Your tools</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <Link key={tool.href} href={tool.locked ? "/pricing" : (tool.href as any)}
            className={`hover-lift group relative flex items-start gap-4 rounded-2xl p-5 ${tool.primary ? "card-elevated ring-gradient" : "card-elevated"}`}>
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tool.primary ? "bg-volt/15 text-volt" : "bg-surface2 text-muted group-hover:text-volt"}`}><tool.icon className="h-5 w-5" /></span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-display font-bold">{tool.title}{tool.locked && <span className="inline-flex items-center gap-1 text-[0.7rem] text-amber"><Lock className="h-3 w-3" /> Pro</span>}</div>
              <div className="mt-0.5 text-sm text-muted">{tool.desc}</div>
            </div>
            <ArrowRight className="ml-auto h-4 w-4 shrink-0 self-center text-muted opacity-0 transition-opacity group-hover:opacity-100" />
          </Link>
        ))}
      </div>

      {/* scouting boards */}
      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold"><LayoutGrid className="h-5 w-5 text-volt" /> Scouting boards</h2>
          <Link href="/dashboard/shadow-team" className="inline-flex items-center gap-1 text-sm text-muted hover:text-volt"><Plus className="h-3.5 w-3.5" /> New board</Link>
        </div>
        {shadowTeams.length === 0 ? (
          <Link href="/dashboard/shadow-team" className="card-elevated hover-lift flex items-center justify-center gap-2 rounded-2xl px-6 py-10 text-sm text-muted">
            <Plus className="h-4 w-4" /> Create your first scouting board
          </Link>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {shadowTeams.map((s) => (
              <Link key={s.id} href={`/dashboard/shadow-team?id=${s.id}` as any} className="card-elevated hover-lift flex items-center justify-between rounded-xl px-4 py-3.5 text-sm">
                <span className="flex items-center gap-2 font-medium"><LayoutGrid className="h-4 w-4 text-muted" /> {s.name}</span><ArrowRight className="h-4 w-4 text-muted" />
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* saved players */}
      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold"><Bookmark className="h-5 w-5 text-volt" /> Saved players</h2>
          <Link href="/scout" className="inline-flex items-center gap-1 text-sm text-muted hover:text-volt">Find more <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
        {shortlist.length === 0 ? (
          <div className="card-elevated rounded-2xl px-6 py-12 text-center text-muted">No saved players yet. Hit the bookmark on any player to build your shortlist.</div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shortlist.map((p) => <PlayerCard key={p.slug} player={p} />)}
          </div>
        )}
      </section>

      {/* saved searches */}
      {searches.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 font-display text-xl font-bold">Saved searches</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {searches.map((s) => {
              const qs = new URLSearchParams(s.query ?? {}).toString();
              return (
                <Link key={s.id} href={`/players?${qs}` as any} className="card-elevated hover-lift flex items-center justify-between rounded-xl px-4 py-3 text-sm">
                  <span className="font-medium">{s.name}</span><span className="text-muted">{s.alert ? "Alerts on" : "Run"} →</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
