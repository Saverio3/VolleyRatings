import type { Metadata } from "next";
import Image from "next/image";
import { setRequestLocale } from "next-intl/server";

export const metadata: Metadata = {
  title: "Volleyball Player Ratings, Rankings & Scouting",
  description: "Every volleyball player rated 1–99 on one scale — high school to pro, women and men. Live rankings, recruiting odds, growth curves and scouting tools across 70 leagues.",
  keywords: ["volleyball ratings", "volleyball rankings", "volleyball stats", "volleyball scouting", "volleyball recruiting", "college volleyball stats", "volleyball player rankings", "women's volleyball rankings"],
  alternates: { canonical: "/" },
};
import { Search, ArrowRight, ArrowUpRight, Trophy, TrendingUp, Gauge, Scale, GraduationCap, Medal, Building2, LineChart, ShieldCheck, Check } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getCounts, getPlayers } from "@/lib/data";
import type { Player } from "@/lib/data/types";
import { CountUp } from "@/components/ui/CountUp";
import { RankingsBoard, type BoardData, type BoardRow } from "@/components/landing/RankingsBoard";

const POS: Record<string, string> = { OH: "Outside", OPP: "Opposite", MB: "Middle", S: "Setter", L: "Libero", DS: "Defender" };
const lite = (p: Player): BoardRow => ({ slug: p.slug, name: p.name, position: p.position, league: p.league?.name ?? "—", rating: p.rating });
function tc(s: string) { return s.replace(/\b([A-ZÀ-Þ][A-ZÀ-Þ'’-]{1,})\b/g, (w) => w[0] + w.slice(1).toLowerCase()); }

async function board(gender: "women" | "men"): Promise<BoardData> {
  const posList = ["OH", "OPP", "MB", "S", "L"] as const;
  const [all, ...byPos] = await Promise.all([
    getPlayers({ gender, sort: "rating", pageSize: 10 }),
    ...posList.map((p) => getPlayers({ gender, position: p as any, sort: "rating", pageSize: 6 })),
  ]);
  const out: BoardData = { all: all.rows.map(lite), OH: [], OPP: [], MB: [], S: [], L: [] };
  posList.forEach((p, i) => { out[p] = byPos[i].rows.map(lite); });
  return out;
}

export default async function Home({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const [counts, women, men, showcasePage] = await Promise.all([
    getCounts(),
    board("women"),
    board("men"),
    getPlayers({ sort: "rating", pageSize: 3 }),
  ]);
  const leader = women.all[0] ?? men.all[0] ?? null;
  const cards = showcasePage.rows;

  return (
    <>
      {/* ───────────────── Hero ───────────────── */}
      <section className="court-bg relative overflow-x-clip">
        <div className="pointer-events-none absolute inset-0 -z-10 grid-lines opacity-[0.5]" />
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-[-20%] top-[-20%] h-[460px] w-[560px] rounded-full bg-volt/10 blur-[130px]" />
          <div className="absolute right-[-15%] top-[8%] h-[400px] w-[400px] rounded-full bg-azure/10 blur-[120px]" />
        </div>

        <div className="mx-auto grid max-w-wide items-center gap-10 px-4 pb-16 pt-12 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24">
          {/* Left */}
          <div className="min-w-0">
            <span className="chip reveal text-volt" style={{ ["--i" as any]: 0 }}>
              <span className="h-1.5 w-1.5 rounded-full bg-volt" /> Students · college · pro — one scale
            </span>
            <h1 className="reveal mt-5 break-words font-display text-[2.4rem] font-extrabold leading-[1.0] tracking-tight sm:text-6xl lg:text-7xl" style={{ ["--i" as any]: 1 }}>
              Every volleyball<br />player, <span className="text-brand-gradient">rated.</span>
            </h1>
            <p className="reveal mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg" style={{ ["--i" as any]: 2 }}>
              Everything you need for volleyball player stats in one place — a single 1–99 rating, growth curves and recruiting projections across {counts.leagues || 70} leagues, from high school to the pros.
            </p>

            <form action="/players" className="reveal mt-7 flex max-w-xl items-center gap-2 rounded-2xl border border-line bg-surface/90 p-2 shadow-xl backdrop-blur focus-within:border-volt/60" style={{ ["--i" as any]: 3 }}>
              <Search className="ml-2 h-5 w-5 shrink-0 text-muted" />
              <input name="q" placeholder="Search players, clubs, leagues…" className="h-11 w-full min-w-0 bg-transparent text-fg placeholder:text-muted focus:outline-none" />
              <button type="submit" className="btn btn-primary h-11 shrink-0 px-4 sm:px-5">Search</button>
            </form>

            <div className="reveal mt-5 flex flex-wrap items-center gap-3" style={{ ["--i" as any]: 4 }}>
              <Link href="/rankings" className="btn btn-primary btn-lg">See the rankings <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/signup" className="btn btn-outline btn-lg">Get your rating</Link>
            </div>

            <div className="reveal mt-9 grid max-w-xl grid-cols-3 gap-4 border-t border-line pt-6" style={{ ["--i" as any]: 5 }}>
              <div className="stat min-w-0"><span className="stat-value text-xl text-volt sm:text-3xl"><CountUp value={counts.players || 76000} />+</span><span className="stat-label mt-1">Players rated</span></div>
              <div className="stat min-w-0"><span className="stat-value text-xl sm:text-3xl"><CountUp value={counts.leagues || 70} /></span><span className="stat-label mt-1">Leagues</span></div>
              <div className="stat min-w-0"><span className="stat-value text-xl sm:text-3xl"><CountUp value={counts.teams || 4600} /></span><span className="stat-label mt-1">Teams</span></div>
            </div>
          </div>

          {/* Right — action showpiece with a holographic card of the live #1 player */}
          <div className="reveal min-w-0" style={{ ["--i" as any]: 3 }}>
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1.5rem] border border-line sm:aspect-[5/4]">
              <Image src="/hero-spike.webp" alt="Volleyball player rising for a spike" fill priority sizes="(max-width: 1024px) 100vw, 46vw" className="object-cover object-[52%_16%]" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg via-bg/10 to-transparent" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-bg/60 to-transparent" />
              {leader && (
                <div className="absolute bottom-3 right-3 w-[44%] max-w-[12rem] animate-float sm:bottom-5 sm:right-5">
                  <div className="ring-gradient glow-volt relative overflow-hidden rounded-2xl border border-amber/60 bg-gradient-to-b from-surface2 to-bg p-3 sm:p-4">
                    <div className="pointer-events-none absolute inset-0 animate-shimmer mix-blend-overlay" style={{ background: "linear-gradient(115deg, transparent 38%, rgb(var(--volt) / 0.35) 48%, rgb(var(--azure) / 0.35) 56%, transparent 66%)", backgroundSize: "250% 100%" }} />
                    <div className="relative flex items-start justify-between">
                      <span className="num font-display text-3xl font-extrabold leading-none text-amber sm:text-4xl">{leader.rating != null ? Math.round(leader.rating) : "—"}</span>
                      <span className="tier tier-low">TOP</span>
                    </div>
                    <span className="relative mt-1 block font-display text-xs font-bold text-fg">{POS[leader.position] ?? leader.position}</span>
                    <span className="relative mt-3 block truncate font-display text-sm font-extrabold uppercase tracking-tight text-fg">{tc(leader.name)}</span>
                    <span className="relative block truncate text-[0.65rem] text-muted">{leader.league}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────── The engine ───────────────── */}
      <section className="mx-auto max-w-wide px-4 py-10 sm:px-6">
        <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
          {[
            { k: "One scale, every level", v: "A high-school libero and a SuperLega star sit on the same 1–99 scale, league-adjusted so the number means the same everywhere." },
            { k: "Per-position models", v: "Outsides, opposites, middles, setters and liberos are each scored on what their role actually does on court." },
            { k: "Shown with confidence", v: "Every rating carries a band — small samples read as a range, never false precision." },
          ].map((x) => (
            <div key={x.k} className="bg-surface p-6">
              <h3 className="font-display text-base font-bold">{x.k}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{x.v}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───────────────── Score cards showcase ───────────────── */}
      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="max-w-xl">
            <span className="chip text-amber"><Medal className="h-3.5 w-3.5" /> The player card</span>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Every player gets a card</h2>
            <p className="mt-3 text-muted">One overall rating, the position, the confidence band and the league behind it — the whole season distilled into something you can read in a second and share anywhere.</p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                ["The big number", "A single league-adjusted rating from 1 to 99."],
                ["Tier colour", "Gold, silver or bronze — quality at a glance, not level."],
                ["Confidence band", "How sure we are, so a hot streak isn't mistaken for a career."],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-3">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-volt/15 text-volt"><Check className="h-3 w-3" /></span>
                  <span><span className="font-semibold text-fg">{t}.</span> <span className="text-muted">{d}</span></span>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {cards.map((p, i) => (
              <ScoreCard key={p.slug} p={p} featured={i === 0} />
            ))}
          </div>
        </div>
      </section>

      {/* ───────────────── Live rankings board ───────────────── */}
      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="mb-7 max-w-2xl">
          <span className="chip text-volt"><Trophy className="h-3.5 w-3.5" /> Rankings</span>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">The rankings, live</h2>
          <p className="mt-3 text-muted">Real players, real numbers. Switch between women and men, and sort by position.</p>
        </div>
        <RankingsBoard women={women} men={men} />
      </section>

      {/* ───────────────── Growth & projection ───────────────── */}
      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="max-w-xl">
            <span className="chip text-azure"><LineChart className="h-3.5 w-3.5" /> Growth &amp; projection</span>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">See the trajectory, not just the snapshot</h2>
            <p className="mt-3 text-muted">Season on season, every rating builds a growth curve. For recruits we turn that into the odds of reaching each level; for college players, a read on pro potential.</p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                [GraduationCap, "High schoolers", "Your chance of playing D1, D2, NAIA or JUCO."],
                [TrendingUp, "College athletes", "A growth curve and a pro-potential projection, US & Europe."],
                [Gauge, "Pro athletes", "Where you rank in the world, by position and league."],
              ].map(([Icon, t, d]) => (
                <li key={t as string} className="flex gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-azure/12 text-azure">{(() => { const I = Icon as any; return <I className="h-4 w-4" />; })()}</span>
                  <span><span className="font-semibold text-fg">{t as string}.</span> <span className="text-muted">{d as string}</span></span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card-elevated p-5 sm:p-6">
            <GrowthCurve />
            <p className="mt-3 text-xs text-muted">How a player&apos;s rating builds and projects over time — illustrative. Real curves appear on every player profile.</p>
          </div>
        </div>
      </section>

      {/* ───────────────── Who it's for ───────────────── */}
      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Built for your side of the net</h2>
          <p className="mt-3 text-muted">Whether you&apos;re chasing a scholarship, climbing the depth chart, going pro — or signing the next one.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: GraduationCap, who: "Students", href: "/students", body: "Turn your stats into a rating colleges understand — and see your real recruiting odds." },
            { icon: TrendingUp, who: "College athletes", href: "/college", body: "Track your growth and get an honest read on your pro potential at home and abroad." },
            { icon: Medal, who: "Pro athletes", href: "/pro", body: "See exactly where you stand in the world, by position and by league." },
            { icon: Building2, who: "Coaches & scouts", href: "/coaches", body: "Find, shortlist and compare talent anywhere on one comparable scale." },
          ].map((c) => (
            <Link key={c.who} href={c.href} className="card-elevated hover-lift group flex flex-col p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-volt/12 text-volt"><c.icon className="h-5 w-5" /></div>
              <h3 className="mt-4 font-display text-lg font-bold">{c.who}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{c.body}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-volt">Learn more <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></span>
            </Link>
          ))}
        </div>
      </section>

      {/* ───────────────── Pricing teaser ───────────────── */}
      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Start free</h2>
            <p className="mt-3 text-muted">Browse every player and ranking for nothing. Upgrade when you want your own card, projections and scouting tools.</p>
          </div>
          <Link href="/pricing" className="btn btn-outline">Compare plans <ArrowUpRight className="h-4 w-4" /></Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { name: "Free", price: "£0", tag: "For fans & players", points: ["Every player & ranking", "Search and compare", "Public player cards"], cta: "Create account", href: "/signup", feat: false },
            { name: "Player Pro", price: "£350/yr", tag: "For players & analysts", points: ["Growth curve & projections", "Compare up to 5 · scout notes", "Smart search & PDF reports"], cta: "Go Pro", href: "/pricing", feat: true },
            { name: "Scout", price: "£1,790/yr", tag: "For clubs & agencies", points: ["Squad-gap & shadow teams", "Unlimited exports & API", "Collaborator seats"], cta: "See plans", href: "/pricing", feat: false },
          ].map((t) => (
            <div key={t.name} className={`card-elevated relative flex flex-col p-6 ${t.feat ? "ring-gradient glow-volt" : ""}`}>
              {t.feat && <span className="tier tier-high absolute right-5 top-5">Popular</span>}
              <span className="text-xs font-semibold text-muted">{t.tag}</span>
              <h3 className="mt-1 font-display text-xl font-bold">{t.name}</h3>
              <p className="mt-2 font-display text-3xl font-extrabold tracking-tight">{t.price}</p>
              <ul className="mt-5 flex-1 space-y-2.5 text-sm">
                {t.points.map((pt) => (
                  <li key={pt} className="flex gap-2.5 text-muted"><Check className="mt-0.5 h-4 w-4 shrink-0 text-volt" />{pt}</li>
                ))}
              </ul>
              <Link href={t.href} className={`btn mt-6 ${t.feat ? "btn-primary" : "btn-outline"}`}>{t.cta}</Link>
            </div>
          ))}
        </div>
      </section>

      {/* ───────────────── Final CTA ───────────────── */}
      <section className="mx-auto max-w-content px-4 pb-20 sm:px-6">
        <div className="ring-gradient card-elevated relative overflow-hidden p-10 text-center sm:p-16">
          <div className="pointer-events-none absolute inset-0 -z-10 grid-lines opacity-40" />
          <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[300px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-volt/10 blur-[110px]" />
          <span className="chip text-volt"><ShieldCheck className="h-3.5 w-3.5" /> Free to start</span>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">Find out where you stand</h2>
          <p className="mx-auto mt-3 max-w-md text-muted">Every player, every level, one rating. See your number — or scout the whole world by it.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup" className="btn btn-primary btn-lg">Get your rating</Link>
            <Link href="/rankings" className="btn btn-outline btn-lg">Explore rankings</Link>
          </div>
        </div>
      </section>
    </>
  );
}

/* ── Score card ── */
function ScoreCard({ p, featured }: { p: Player; featured?: boolean }) {
  const r = p.rating != null ? Math.round(p.rating) : null;
  const initials = p.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const tierBorder = (r ?? 0) >= 90 ? "border-amber/60" : (r ?? 0) >= 80 ? "border-volt/50" : "border-line";
  const numColor = (r ?? 0) >= 90 ? "text-amber" : (r ?? 0) >= 80 ? "text-volt" : "text-azure";
  return (
    <div className={`relative overflow-hidden rounded-2xl border ${tierBorder} bg-gradient-to-b from-surface2 to-bg p-3 ${featured ? "glow-volt col-span-2 sm:col-span-1" : ""}`}>
      <div className="pointer-events-none absolute inset-0 animate-shimmer mix-blend-overlay" style={{ background: "linear-gradient(115deg, transparent 40%, rgb(var(--volt) / 0.28) 49%, rgb(var(--azure) / 0.28) 56%, transparent 66%)", backgroundSize: "260% 100%" }} />
      <div className="relative flex items-start justify-between">
        <span className={`num font-display text-3xl font-extrabold leading-none ${numColor}`}>{r ?? "—"}</span>
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-surface font-display text-xs font-bold text-muted">{initials}</span>
      </div>
      <span className="relative mt-1 block text-[0.7rem] font-bold text-fg">{(POS[p.position] ?? p.position)}</span>
      {p.ratingLow != null && p.ratingHigh != null && (
        <span className="relative mt-2 block text-[0.62rem] text-muted">Band {Math.round(p.ratingLow)}–{Math.round(p.ratingHigh)}</span>
      )}
      <span className="relative mt-2 block truncate font-display text-xs font-extrabold uppercase tracking-tight text-fg">{tc(p.name)}</span>
      <span className="relative block truncate text-[0.6rem] text-muted">{p.league?.name ?? "—"}</span>
    </div>
  );
}

/* ── Growth curve (illustrative SVG) ── */
function GrowthCurve() {
  return (
    <svg viewBox="0 0 520 300" className="w-full" role="img" aria-label="A rating rising from high school to professional with a projection band">
      <defs>
        <linearGradient id="cg" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="rgb(var(--azure))" />
          <stop offset=".55" stopColor="rgb(var(--volt))" />
          <stop offset="1" stopColor="rgb(var(--amber))" />
        </linearGradient>
        <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="rgb(var(--volt))" stopOpacity=".26" />
          <stop offset="1" stopColor="rgb(var(--volt))" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g stroke="rgb(var(--line))" strokeWidth="1">
        <line x1="40" y1="40" x2="40" y2="258" /><line x1="40" y1="258" x2="500" y2="258" />
        <line x1="40" y1="100" x2="500" y2="100" /><line x1="40" y1="160" x2="500" y2="160" /><line x1="40" y1="220" x2="500" y2="220" />
      </g>
      <g fill="rgb(var(--muted))" fontFamily="var(--font-sans)" fontSize="11">
        <text x="10" y="44">99</text><text x="10" y="104">80</text><text x="10" y="164">60</text><text x="10" y="224">40</text>
        <text x="54" y="276">High school</text><text x="236" y="276">College</text><text x="430" y="276">Pro</text>
      </g>
      <path d="M330 150 L430 70 L470 60 L470 130 L430 128 L330 176 Z" fill="url(#fade)" />
      <path d="M60 212 L150 196 L240 150 L330 150" fill="none" stroke="url(#cg)" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M330 150 L430 96 L470 92" fill="none" stroke="rgb(var(--volt))" strokeWidth="2.5" strokeDasharray="4 5" strokeLinecap="round" />
      <g fill="rgb(var(--fg))"><circle cx="60" cy="212" r="4" /><circle cx="150" cy="196" r="4" /><circle cx="240" cy="150" r="4" /><circle cx="330" cy="150" r="5" fill="rgb(var(--volt))" /></g>
    </svg>
  );
}
