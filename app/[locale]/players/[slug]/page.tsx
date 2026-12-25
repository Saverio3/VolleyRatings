import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getPlayer, getPlayerVitals, getPlayerSeasons, getRadar, getSimilar, topPlayerSlugs, getProspectBySlug, getLeague } from "@/lib/data";
import type { Player } from "@/lib/data/types";
import { getSavedSlugs, getScoutNotes } from "@/lib/workspace-reads";
import { getAccount, getAccountPlan } from "@/lib/auth";
import { SaveButton } from "@/components/workspace/SaveButton";
import { ScoutNotes } from "@/components/workspace/ScoutNotes";
import { PositionChip } from "@/components/ui/PositionChip";
import { Flag } from "@/components/ui/Flag";
import { ClubCrest } from "@/components/ui/ClubCrest";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { CareerStats } from "@/components/player/CareerStats";
import { AdvancedAnalytics } from "@/components/player/AdvancedAnalytics";
import { TrajectoryProjection } from "@/components/player/TrajectoryProjection";
import { computeProjection } from "@/lib/analytics/projection";
import { positionMeta } from "@/lib/ui/scales";
import { Scale, Info, ArrowUpRight, FileDown, TrendingUp, Lock, Cake, Ruler, Weight, MoveVertical, Hand, MapPin, ArrowRight, Bell } from "lucide-react";

export const dynamicParams = true;
export const revalidate = 0;

export function generateStaticParams() {
  const slugs = topPlayerSlugs(48);
  return routing.locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getPlayer(params.slug);
  if (!p) return { title: "Player — VolleyRatings" };
  const r = p.rating != null ? ` · VR ${Math.round(p.rating)}` : "";
  return {
    title: `${p.name} — ${positionMeta[p.position].full}, ${p.club.name}${r} | VolleyRatings`,
    description: `${p.name}: league-adjusted VolleyRatings score, season stats, growth and projections for ${p.club.name} (${p.league.name}).`,
  };
}

function tc(s: string) { return s.replace(/\b([A-ZÀ-Þ][A-ZÀ-Þ'’-]{1,})\b/g, (w) => w[0] + w.slice(1).toLowerCase()); }
function ageFrom(dob: string | null): number | null {
  if (!dob) return null; const d = new Date(dob); if (isNaN(+d)) return null;
  const t = new Date(); let a = t.getFullYear() - d.getFullYear();
  const m = t.getMonth() - d.getMonth(); if (m < 0 || (m === 0 && t.getDate() < d.getDate())) a--;
  return a >= 0 && a < 70 ? a : null;
}
const ratingTone = (r: number | null) => (r == null ? "muted" : r >= 90 ? "amber" : r >= 80 ? "volt" : r >= 70 ? "azure" : "muted");

export default async function PlayerPage({ params }: { params: { locale: string; slug: string } }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("player");
  const p = await getPlayer(params.slug);
  if (!p) notFound();

  const [vitals, radar, seasons, similar, savedSlugs, notes, account, plan, prospect, league] = await Promise.all([
    getPlayerVitals(p.slug), getRadar(p.slug), getPlayerSeasons(p.slug), getSimilar(p.slug, 8),
    getSavedSlugs(), getScoutNotes(p.slug), getAccount(), getAccountPlan(), getProspectBySlug(p.slug), getLeague(p.league.slug),
  ]);
  const nationality = p.nationality ?? vitals.nationality;
  const canSeeProjection = plan.features.trajectory;
  const projection = canSeeProjection ? computeProjection(seasons, vitals.dob, p.position) : null;

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Person", name: p.name,
    jobTitle: positionMeta[p.position].full, nationality: nationality ?? undefined,
    memberOf: { "@type": "SportsTeam", name: p.club.name },
  };

  return (
    <div className="mx-auto max-w-wide px-4 py-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* breadcrumb */}
      <nav className="mb-5 flex items-center gap-1.5 text-sm text-muted">
        <Link href="/players" className="hover:text-volt">{t("breadcrumb")}</Link>
        <span>/</span><span className="text-fg">{tc(p.name)}</span>
      </nav>

      {/* ── Hero: FUT card + identity ── */}
      <section className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <div className="mx-auto w-full max-w-[300px] lg:mx-0">
          <PlayerHeroCard p={p} nationality={nationality} />
        </div>

        <div className="min-w-0">
          <div className="card-elevated ring-gradient relative h-full overflow-hidden rounded-3xl p-6 sm:p-8">
            <div className="pointer-events-none absolute inset-0 -z-10 grid-lines opacity-25" />
            <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-volt/10 blur-3xl" />
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <PositionChip position={p.position} full />
              {nationality && <span className="chip"><Flag country={nationality} size={16} /> {nationality}</span>}
              <span className="chip">{p.season}</span>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl">{tc(p.name)}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
              <Link href={`/clubs/${p.club.slug}`} className="flex items-center gap-1.5 hover:text-volt"><ClubCrest name={p.club.name} logoUrl={p.club.logoUrl} /> {p.club.name}</Link>
              <Link href={`/leagues/${p.league.slug}`} className="hover:text-volt">{p.league.name}</Link>
            </div>

            {/* vitals */}
            <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-6 sm:grid-cols-3">
              <Vital icon={Cake} label="Age" value={ageFrom(vitals.dob) != null ? `${ageFrom(vitals.dob)}` : null} sub={vitals.dob ? new Date(vitals.dob).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : undefined} />
              <Vital icon={Ruler} label="Height" value={vitals.heightCm ? `${vitals.heightCm} cm` : null} />
              <Vital icon={Weight} label="Weight" value={vitals.weightKg ? `${vitals.weightKg} kg` : null} />
              <Vital icon={MoveVertical} label="Spike reach" value={vitals.spikeReachCm ? `${vitals.spikeReachCm} cm` : null} />
              <Vital icon={MoveVertical} label="Block reach" value={vitals.blockReachCm ? `${vitals.blockReachCm} cm` : null} />
              <Vital icon={Hand} label="Hand" value={vitals.dominantHand ? tc(vitals.dominantHand) : null} />
              <Vital icon={MapPin} label="Born" value={vitals.birthplace ? tc(vitals.birthplace) : null} />
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <Link href={`/compare?players=${p.slug}`} className="btn btn-primary h-10 px-4 text-sm"><Scale className="h-4 w-4" /> {t("compareCta")}</Link>
              <SaveButton slug={p.slug} initialSaved={savedSlugs.has(p.slug)} variant="full" />
              {account && <Link href={`/dashboard/alerts?add=${p.slug}`} className="btn btn-ghost h-10 px-4 text-sm"><Bell className="h-4 w-4" /> Alert me</Link>}
              {plan.limits.pdfExportsPerMonth !== 0 && (
                <a href={`/api/report/player/${p.slug}`} className="btn btn-ghost h-10 px-4 text-sm"><FileDown className="h-4 w-4" /> {t("report")}</a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Skill profile + season stats + career (merged) ── */}
      <CareerStats
        seasons={seasons}
        radar={radar.data}
        cohortSize={radar.cohortSize}
        leagueName={p.league.name}
        positionLabel={positionMeta[p.position].full}
      />

      {/* ── Trajectory & projection (gated) ── */}
      {canSeeProjection ? (
        projection && <TrajectoryProjection p={projection} playerName={p.name} />
      ) : (
        <LockedTeaser
          title="Trajectory & projection"
          body="See this player's career curve, where they sit versus the typical arc for their position, and a forward projection with confidence bands — validated on thousands of real player seasons."
        />
      )}

      {/* ── Pro potential (gated) ── */}
      {prospect && (canSeeProjection ? (
        <section className="mt-6 card-elevated ring-gradient relative overflow-hidden rounded-3xl p-6">
          <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-volt/10 blur-3xl" />
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-volt" />
            <h2 className="font-display text-lg font-bold">Pro potential</h2>
            <span className={`tier ${prospect.tier.startsWith("top") ? "tier-high" : prospect.tier === "pro potential" ? "tier-med" : "tier-low"}`}>{prospect.tier.replace(" potential", "")}</span>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            <div>
              <div className="stat-label">Pro outlook</div>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full bg-brand-gradient" style={{ width: `${Math.round(prospect.proOutlook)}%` }} /></div>
                <span className="num text-sm font-bold">{Math.round(prospect.proOutlook)}</span>
              </div>
              <p className="mt-1.5 text-xs text-muted">Percentile likelihood of turning pro.</p>
            </div>
            <div className="stat"><span className="num stat-value text-3xl text-volt">{Math.round(prospect.pTop * 100)}%</span><span className="stat-label mt-1">Reaches a top league</span></div>
            <div>
              <div className="stat-label">Resembles</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {prospect.similar.slice(0, 3).map((s) => <span key={s.id} className="chip">{tc(s.name)}</span>)}
                {!prospect.similar.length && <span className="text-sm text-muted">—</span>}
              </div>
            </div>
          </div>
          <p className="mt-4 border-t border-line pt-3 text-xs text-muted">From the CollegeToPro model, cross-validated on real college→pro outcomes.</p>
        </section>
      ) : (
        <LockedTeaser
          title="Pro potential & recruiting odds"
          body="See this player's probability of turning pro, the level she's projected to reach, and the past players she most resembles."
        />
      ))}

      {/* advanced analytics (gated) */}
      {canSeeProjection && (
        <AdvancedAnalytics
          seasons={seasons}
          percentile={p.percentile}
          leagueName={p.league.name}
          leagueStrength={league?.strengthCoefficient ?? null}
          position={p.position}
          proOutlook={prospect?.proOutlook ?? null}
        />
      )}

      {/* method + scout notes */}
      <section className="mt-6 card-elevated rounded-3xl p-5">
        <div className="flex gap-3"><Info className="h-5 w-5 shrink-0 text-azure" /><p className="text-sm text-muted">{t("methodNote")}</p></div>
      </section>
      <div className="mt-6"><ScoutNotes slug={p.slug} initial={notes} canUse={plan.features.scoutNotes} authed={!!account} /></div>

      {/* similar (paid) */}
      {similar.length > 0 && (
        plan.features.similarPlayer ? (
          <section className="mt-10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">{t("similarTitle")}</h2>
              <Link href={`/players?position=${p.position}`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-volt">{t("seeAll")} <ArrowUpRight className="h-3.5 w-3.5" /></Link>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {similar.slice(0, 4).map((s) => <PlayerCard key={s.slug} player={s} />)}
            </div>
          </section>
        ) : (
          <section className="mt-10">
            <h2 className="mb-4 font-display text-xl font-bold">{t("similarTitle")}</h2>
            <div className="card-elevated ring-gradient relative overflow-hidden rounded-3xl p-6">
              <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-volt/10 blur-3xl" />
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-volt/15 text-volt"><Lock className="h-4 w-4" /></span>
                    <h3 className="font-display text-lg font-bold">Players like {tc(p.name)}</h3>
                    <span className="tier tier-high">Player Pro</span>
                  </div>
                  <p className="mt-2 text-sm text-muted">Find the closest stylistic and statistical matches to this player across every tracked league — the fastest way to build a shortlist of alternatives.</p>
                </div>
                <Link href="/pricing" className="btn btn-primary h-10 shrink-0 px-5 text-sm">Unlock now <ArrowRight className="h-4 w-4" /></Link>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-4 blur-sm select-none lg:grid-cols-4" aria-hidden>
                {similar.slice(0, 4).map((s) => <PlayerCard key={s.slug} player={s} />)}
              </div>
            </div>
          </section>
        )
      )}
    </div>
  );
}

/* ── FUT-style hero card ── */
function PlayerHeroCard({ p, nationality }: { p: Player; nationality: string | null }) {
  const r = p.rating != null ? Math.round(p.rating) : null;
  const tone = ratingTone(p.rating);
  const border = tone === "amber" ? "border-amber/60" : tone === "volt" ? "border-volt/50" : "border-azure/50";
  const num = tone === "amber" ? "text-amber" : tone === "volt" ? "text-volt" : "text-azure";
  const initials = p.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className={`glow-volt relative aspect-[3/4.2] overflow-hidden rounded-[1.5rem] border ${border} bg-gradient-to-b from-surface2 via-surface to-bg p-5`}>
      <div className="pointer-events-none absolute inset-0 animate-shimmer mix-blend-overlay" style={{ background: "linear-gradient(118deg, transparent 40%, rgb(var(--volt) / 0.28) 49%, rgb(var(--azure) / 0.28) 56%, transparent 66%)", backgroundSize: "260% 100%" }} />
      <div className="relative flex items-start justify-between">
        <div>
          <div className={`num font-display text-6xl font-extrabold leading-none ${num}`}>{r ?? "—"}</div>
          <div className="mt-1 font-display text-sm font-bold tracking-wide text-fg">{positionMeta[p.position].label}</div>
          {p.ratingLow != null && p.ratingHigh != null && <div className="mt-1 text-[0.7rem] text-muted">Band {Math.round(p.ratingLow)}–{Math.round(p.ratingHigh)}</div>}
        </div>
        {nationality ? <Flag country={nationality} size={34} /> : null}
      </div>
      <div className="relative mx-auto mt-3 grid aspect-square w-[62%] place-items-center rounded-full bg-bg/50 font-display text-4xl font-extrabold text-muted ring-1 ring-line">
        {initials}
      </div>
      <div className="relative mt-auto pt-4 text-center">
        <div className="truncate font-display text-xl font-extrabold uppercase tracking-tight text-fg">{tc(p.name)}</div>
        <div className="mt-0.5 truncate text-xs text-muted">{p.club.name} · {p.league.name}</div>
      </div>
    </div>
  );
}

/* ── Vital item ── */
function Vital({ icon: Icon, label, value, sub }: { icon: any; label: string; value: string | null; sub?: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-wide text-muted"><Icon className="h-3.5 w-3.5" /> {label}</div>
      <div className={`mt-1 font-display text-lg font-bold ${value ? "text-fg" : "text-muted/60"}`}>{value ?? "N/A"}</div>
      {sub && value && <div className="text-[0.7rem] text-muted">{sub}</div>}
    </div>
  );
}

/* ── Locked premium teaser ── */
function LockedTeaser({ title, body }: { title: string; body: string }) {
  return (
    <section className="mt-6 card-elevated ring-gradient relative overflow-hidden rounded-3xl p-6">
      <div className="pointer-events-none absolute inset-0 -z-10 grid-lines opacity-20" />
      <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-volt/10 blur-3xl" />
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-volt/15 text-volt"><Lock className="h-4 w-4" /></span>
            <h2 className="font-display text-lg font-bold">{title}</h2>
            <span className="tier tier-high">Player Pro</span>
          </div>
          <p className="mt-2 text-sm text-muted">{body}</p>
        </div>
        <Link href="/pricing" className="btn btn-primary h-10 shrink-0 px-5 text-sm">Unlock now <ArrowRight className="h-4 w-4" /></Link>
      </div>
      {/* blurred preview */}
      <div className="mt-5 grid gap-5 blur-sm select-none sm:grid-cols-3" aria-hidden>
        <div><div className="stat-label">Pro outlook</div><div className="mt-1 h-2.5 overflow-hidden rounded-full bg-surface2"><div className="h-full w-3/4 rounded-full bg-brand-gradient" /></div></div>
        <div className="stat"><span className="num stat-value text-3xl text-volt">••%</span><span className="stat-label mt-1">Reaches a top league</span></div>
        <div><div className="stat-label">Resembles</div><div className="mt-1.5 flex gap-1.5"><span className="chip">••••</span><span className="chip">••••</span></div></div>
      </div>
    </section>
  );
}
