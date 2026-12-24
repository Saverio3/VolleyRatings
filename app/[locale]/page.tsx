import Image from "next/image";
import { setRequestLocale } from "next-intl/server";
import { Search, ArrowUpRight, ArrowRight, Gauge, Scale, Target, TrendingUp, Trophy, Users2, Building2, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getCounts, getRankings } from "@/lib/data";
import { CountUp } from "@/components/ui/CountUp";

const POS: Record<string, string> = { OH: "Outside", OPP: "Opposite", MB: "Middle", S: "Setter", L: "Libero", DS: "Defender" };

export default async function Home({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const [counts, top] = await Promise.all([getCounts(), getRankings({ limit: 6 })]);
  const leaders = top.slice(0, 5);

  return (
    <>
      {/* ───────────────── Hero ───────────────── */}
      <section className="court-bg relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 grid-lines opacity-[0.5]" />
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-[-10%] top-[-20%] h-[520px] w-[720px] rounded-full bg-volt/10 blur-[130px]" />
          <div className="absolute right-[-5%] top-[10%] h-[420px] w-[420px] rounded-full bg-azure/10 blur-[120px]" />
        </div>

        <div className="mx-auto grid max-w-wide items-center gap-12 px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:grid-cols-[1.05fr_0.95fr] lg:pb-28">
          {/* Left */}
          <div className="min-w-0">
            <span className="chip reveal text-volt" style={{ ["--i" as any]: 0 }}>
              <span className="h-1.5 w-1.5 rounded-full bg-volt" /> Women&apos;s &amp; men&apos;s volleyball · live data
            </span>
            <h1 className="reveal mt-5 font-display text-[3rem] font-extrabold leading-[0.93] tracking-tight sm:text-7xl" style={{ ["--i" as any]: 1 }}>
              Every volleyball<br />player, <span className="text-brand-gradient">rated.</span>
            </h1>
            <p className="reveal mt-5 max-w-xl text-lg leading-relaxed text-muted" style={{ ["--i" as any]: 2 }}>
              League-adjusted player ratings, pro-potential projections and squad analysis across {counts.leagues || 60} leagues — the scouting layer the sport never had.
            </p>

            <form action="/players" className="reveal mt-8 flex max-w-xl items-center gap-2 rounded-2xl border border-line bg-surface/90 p-2 shadow-xl backdrop-blur focus-within:border-volt/60" style={{ ["--i" as any]: 3 }}>
              <Search className="ml-2 h-5 w-5 shrink-0 text-muted" />
              <input name="q" placeholder="Search 25,000+ players, clubs and leagues…" className="h-11 w-full bg-transparent text-fg placeholder:text-muted focus:outline-none" />
              <button type="submit" className="btn btn-primary h-11 px-5">Search</button>
            </form>

            <div className="reveal mt-5 flex flex-wrap items-center gap-3" style={{ ["--i" as any]: 4 }}>
              <Link href="/rankings" className="btn btn-outline btn-lg">See the rankings <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/for-clubs" className="inline-flex items-center gap-1.5 px-2 text-sm font-semibold text-muted hover:text-volt">For clubs &amp; agents <ArrowUpRight className="h-4 w-4" /></Link>
            </div>

            {/* Live stat row */}
            <div className="reveal mt-10 grid max-w-xl grid-cols-3 gap-4 sm:gap-6 border-t border-line pt-6" style={{ ["--i" as any]: 5 }}>
              <div className="stat min-w-0"><span className="stat-value text-xl sm:text-3xl text-volt"><CountUp value={counts.players || 25000} />+</span><span className="stat-label mt-1">Players rated</span></div>
              <div className="stat min-w-0"><span className="stat-value text-xl sm:text-3xl"><CountUp value={counts.leagues || 60} /></span><span className="stat-label mt-1">Leagues</span></div>
              <div className="stat min-w-0"><span className="stat-value text-xl sm:text-3xl"><CountUp value={counts.teams || 1685} /></span><span className="stat-label mt-1">Teams</span></div>
            </div>
          </div>

          {/* Right — action showpiece + live top-rated spotlight */}
          <div className="reveal space-y-4" style={{ ["--i" as any]: 3 }}>
            {/* FUT-style action stage with a holographic card of the real #1 player */}
            <div className="relative h-[280px] overflow-hidden rounded-[1.5rem] border border-line sm:h-[360px]">
              <Image src="/hero-spike.webp" alt="Volleyball player rising for a spike" fill priority sizes="(max-width: 1024px) 100vw, 44vw" className="object-cover object-[50%_18%]" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg via-bg/10 to-transparent" />
              {leaders[0] && (
                <div className="absolute bottom-4 right-4 w-40 animate-float">
                  <div className="ring-gradient glow-volt relative overflow-hidden rounded-2xl border border-amber/60 bg-gradient-to-b from-surface2 to-bg p-3">
                    <div className="pointer-events-none absolute inset-0 animate-shimmer mix-blend-overlay" style={{ background: "linear-gradient(115deg, transparent 38%, rgb(var(--volt) / 0.35) 48%, rgb(var(--azure) / 0.35) 56%, transparent 66%)", backgroundSize: "250% 100%" }} />
                    <div className="relative flex items-start justify-between">
                      <span className="num font-display text-3xl font-extrabold leading-none text-amber">{leaders[0].rating != null ? Math.round(leaders[0].rating) : "—"}</span>
                      <span className="tier tier-high">TOP</span>
                    </div>
                    <span className="relative mt-1 block font-display text-xs font-bold text-fg">{POS[leaders[0].position] ?? leaders[0].position}</span>
                    <span className="relative mt-3 block truncate font-display text-sm font-extrabold uppercase tracking-tight text-fg">{leaders[0].name}</span>
                    <span className="relative block truncate text-[0.65rem] text-muted">{leaders[0].league?.name ?? "—"}</span>
                  </div>
                </div>
              )}
            </div>
            <div className="ring-gradient card-elevated glow-volt relative overflow-hidden rounded-[1.5rem] p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-volt" />
                  <span className="font-display text-sm font-bold tracking-tight">Top rated right now</span>
                </div>
                <Link href="/rankings" className="text-xs font-semibold text-muted hover:text-volt">View all</Link>
              </div>
              <ol className="mt-4 space-y-1.5">
                {leaders.map((p, i) => (
                  <li key={p.slug}>
                    <Link href={`/players/${p.slug}`} className="group flex items-center gap-3 rounded-xl border border-transparent px-2.5 py-2.5 transition-colors hover:border-line hover:bg-surface2">
                      <span className="w-5 text-center font-display text-sm font-bold text-muted">{i + 1}</span>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface2 font-display text-xs font-bold text-muted">
                        {p.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{p.name}</span>
                        <span className="block truncate text-xs text-muted">{POS[p.position] ?? p.position} · {p.league?.name ?? "—"}</span>
                      </span>
                      <span className="num font-display text-xl font-extrabold text-volt">{p.rating != null ? Math.round(p.rating) : "—"}</span>
                    </Link>
                  </li>
                ))}
              </ol>
              <p className="mt-3 border-t border-line pt-3 text-[0.7rem] leading-relaxed text-muted">
                League-adjusted, position-specific ratings on a 0–100 scale. Updated as new matches land.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────── The engine (substance strip) ───────────────── */}
      <section className="mx-auto max-w-wide px-4 py-8 sm:px-6">
        <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
          {[
            { k: "League-adjusted", v: "Every rating is bridged across leagues so a Polish 82 means the same as a Brazilian 82." },
            { k: "Per-position models", v: "Outsides, opposites, middles, setters and liberos are each scored on what their role actually does." },
            { k: "Shown with uncertainty", v: "Each rating carries a confidence band — small samples read as ranges, not false precision." },
          ].map((x) => (
            <div key={x.k} className="bg-surface p-6">
              <h3 className="font-display text-base font-bold">{x.k}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{x.v}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───────────────── Capabilities bento ───────────────── */}
      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Everything you need to find, value and compare players</h2>
          <p className="mt-3 text-muted">One database, from grassroots college hitters to the world&apos;s best — built for the people who make transfer decisions.</p>
        </div>

        <div className="mt-10 grid auto-rows-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <BentoCard href="/players" icon={Gauge} title="Player ratings & profiles" wide
            body="A single league-adjusted number per player, a confidence band, a position radar and the full season history behind it." />
          <BentoCard href="/rankings" icon={Trophy} title="Rankings"
            body="The best players in the world — or in any league, any position — sortable and filterable." />
          <BentoCard href="/compare" icon={Scale} title="Compare"
            body="Put players head-to-head on an overlaid radar and a stat-by-stat table." />
          <BentoCard href="/dashboard/squad-gap" icon={Target} title="Squad gap analysis" badge="Club"
            body="See exactly where a roster is strong or thin by position, and which available players would lift it most." />
          <BentoCard href="/prospects" icon={TrendingUp} title="Pro potential" badge="New" wide
            body="For NCAA players: the probability they turn pro, the level they're likely to reach, and the past players they most resemble." />
          <BentoCard href="/leagues" icon={Building2} title="Leagues & clubs"
            body="Browse 60 leagues and 1,600+ clubs, each with full rosters and league-strength context." />
        </div>
      </section>

      {/* ───────────────── Who it's for ───────────────── */}
      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: Building2, who: "Clubs", href: "/for-clubs", body: "Find undervalued signings, fill squad gaps and benchmark targets against your league." },
            { icon: UserRound, who: "Agents", href: "/for-agents", body: "Prove a player's level with league-adjusted numbers buyers across Europe will trust." },
            { icon: Users2, who: "Fans & media", href: "/for-fans", body: "Settle the debates — who's really the best, by position, by league, by the numbers." },
          ].map((c) => (
            <Link key={c.who} href={c.href} className="card-elevated hover-lift group p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-volt/12 text-volt"><c.icon className="h-5 w-5" /></div>
              <h3 className="mt-4 font-display text-lg font-bold">For {c.who.toLowerCase()}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{c.body}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-volt">Learn more <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></span>
            </Link>
          ))}
        </div>
      </section>

      {/* ───────────────── Final CTA ───────────────── */}
      <section className="mx-auto max-w-content px-4 pb-16 sm:px-6">
        <div className="ring-gradient card-elevated relative overflow-hidden p-10 text-center sm:p-16">
          <div className="pointer-events-none absolute inset-0 -z-10 grid-lines opacity-40" />
          <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[300px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-volt/10 blur-[110px]" />
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Start scouting by the numbers</h2>
          <p className="mx-auto mt-3 max-w-md text-muted">Free to browse every player and ranking. Upgrade for squad tools, exports and the full prospect model.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup" className="btn btn-primary btn-lg">Create free account</Link>
            <Link href="/pricing" className="btn btn-outline btn-lg">See pricing</Link>
          </div>
        </div>
      </section>
    </>
  );
}

function BentoCard({ href, icon: Icon, title, body, badge, wide }: { href: string; icon: any; title: string; body: string; badge?: string; wide?: boolean }) {
  return (
    <Link href={href} className={`card-elevated hover-lift group flex flex-col p-6 ${wide ? "sm:col-span-2" : ""}`}>
      <div className="flex items-center justify-between">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-volt/12 text-volt"><Icon className="h-5 w-5" /></div>
        {badge && <span className={`tier ${badge === "New" ? "tier-high" : "tier-med"}`}>{badge}</span>}
      </div>
      <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{body}</p>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-volt opacity-0 transition-opacity group-hover:opacity-100">Open <ArrowRight className="h-3.5 w-3.5" /></span>
    </Link>
  );
}
