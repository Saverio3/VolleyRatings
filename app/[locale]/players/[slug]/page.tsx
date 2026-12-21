import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getPlayer, getPlayerSeasons, getRadar, getSimilar, topPlayerSlugs, getProspectBySlug } from "@/lib/data";
import { getSavedSlugs, getScoutNotes } from "@/lib/workspace-reads";
import { getAccount, getAccountPlan } from "@/lib/auth";
import { SaveButton } from "@/components/workspace/SaveButton";
import { ScoutNotes } from "@/components/workspace/ScoutNotes";
import { RatingBadge } from "@/components/ui/RatingBadge";
import { PositionChip } from "@/components/ui/PositionChip";
import { Flag } from "@/components/ui/Flag";
import { ClubCrest } from "@/components/ui/ClubCrest";
import { ProfileBars } from "@/components/player/ProfileBars";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { SeasonStats } from "@/components/player/SeasonStats";
import { positionMeta } from "@/lib/ui/scales";
import { Scale, Info, ArrowUpRight, FileDown, TrendingUp } from "lucide-react";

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
    description: `${p.name}: opponent-adjusted VolleyRatings score, percentile and season stats for ${p.club.name} (${p.league.name}).`,
  };
}

export default async function PlayerPage({ params }: { params: { locale: string; slug: string } }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("player");
  const p = await getPlayer(params.slug);
  if (!p) notFound();

  const [radar, seasons, similar, savedSlugs, notes, account, plan, prospect] = await Promise.all([
    getRadar(p.slug), getPlayerSeasons(p.slug), getSimilar(p.slug, 8), getSavedSlugs(), getScoutNotes(p.slug), getAccount(), getAccountPlan(), getProspectBySlug(p.slug),
  ]);
  const band = p.ratingHigh != null && p.ratingLow != null ? Math.round(p.ratingHigh - p.ratingLow) : null;

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Person", name: p.name,
    jobTitle: positionMeta[p.position].full, nationality: p.nationality ?? undefined,
    memberOf: { "@type": "SportsTeam", name: p.club.name },
  };

  return (
    <div className="mx-auto max-w-wide px-4 py-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* breadcrumb */}
      <nav className="mb-5 flex items-center gap-1.5 text-sm text-muted">
        <Link href="/players" className="hover:text-volt">{t("breadcrumb")}</Link>
        <span>/</span><span className="text-fg">{p.name}</span>
      </nav>

      {/* hero */}
      <section className="card-elevated ring-gradient relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute inset-0 -z-10 grid-lines opacity-30" />
        <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-volt/10 blur-3xl" />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl bg-surface2 font-display text-2xl font-bold text-muted">
            {p.name.split(" ").map((s) => s[0]).slice(0, 2).join("")}
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <PositionChip position={p.position} full />
              {p.nationality && <span className="chip"><Flag country={p.nationality} /> {p.nationality}</span>}
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{p.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
              <Link href={`/clubs/${p.club.slug}`} className="flex items-center gap-1.5 hover:text-volt">
                <ClubCrest name={p.club.name} logoUrl={p.club.logoUrl} /> {p.club.name}
              </Link>
              <Link href={`/leagues/${p.league.slug}`} className="hover:text-volt">{p.league.name}</Link>
              <span>· {p.season}</span>
            </div>
          </div>
          <div className="flex items-center gap-6 sm:flex-col sm:items-end">
            <RatingBadge rating={p.rating} size={104} stroke={8} showLabel />
            <div className="text-sm text-muted sm:text-right">
              {p.percentile != null && <div>{t("percentile", { n: 100 - p.percentile })}</div>}
              {band != null && <div className="flex items-center gap-1" title={t("bandTip")}>
                <Info className="h-3.5 w-3.5" /> {t("band", { lo: Math.round(p.ratingLow!), hi: Math.round(p.ratingHigh!) })}
              </div>}
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href={`/compare?players=${p.slug}`} className="btn btn-primary h-10 px-4 text-sm">
            <Scale className="h-4 w-4" /> {t("compareCta")}
          </Link>
          <SaveButton slug={p.slug} initialSaved={savedSlugs.has(p.slug)} variant="full" />
          {plan.limits.pdfExportsPerMonth !== 0 && (
            <a href={`/api/report/player/${p.slug}`} className="btn btn-ghost h-10 px-4 text-sm"><FileDown className="h-4 w-4" /> {t("report")}</a>
          )}
          <Link href={`/players?position=${p.position}&league=${p.league.slug}`} className="btn btn-ghost h-10 px-4 text-sm">
            {t("similarRole")}
          </Link>
        </div>
      </section>

      {/* radar + bars */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section className="card-elevated rounded-3xl p-6">
          <h2 className="mb-1 font-display text-lg font-bold">{t("profileTitle")}</h2>
          <p className="mb-4 text-sm text-muted">{radar.cohortSize >= 10 ? `Percentile vs ${radar.cohortSize} ${p.position} players in ${p.league.name}` : "Percentile within position"}</p>
          <ProfileBars data={radar.data} />
        </section>

        <SeasonStats seasons={seasons} />
      </div>

      {/* Pro potential (NCAA prospects) */}
      {prospect && (
        <section className="mt-6 card-elevated ring-gradient relative overflow-hidden rounded-3xl p-6">
          <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-volt/10 blur-3xl" />
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-volt" />
            <h2 className="font-display text-lg font-bold">Pro potential</h2>
            <span className={`tier ${prospect.tier.startsWith("top") ? "tier-high" : prospect.tier === "pro potential" ? "tier-med" : "tier-low"}`}>
              {prospect.tier.replace(" potential", "")}
            </span>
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
                {prospect.similar.slice(0, 3).map((s) => (
                  <span key={s.id} className="chip">{s.name}</span>
                ))}
                {!prospect.similar.length && <span className="text-sm text-muted">—</span>}
              </div>
            </div>
          </div>
          <p className="mt-4 border-t border-line pt-3 text-xs text-muted">
            From the CollegeToPro model, cross-validated on real college→pro outcomes. A precise future rating isn&apos;t shown — where a player signs depends on more than her college numbers.
          </p>
        </section>
      )}

      {/* career history (from our own multi-season data) */}
      {seasons.length > 0 && (
        <section className="mt-6 card-elevated rounded-3xl p-6">
          <h2 className="mb-4 font-display text-lg font-bold">Career</h2>
          <div className="space-y-2">
            {seasons.map((s) => (
              <div key={`${s.league?.slug ?? "x"}-${s.season}`} className="flex items-center justify-between gap-3 border-b border-border/40 pb-2 text-sm last:border-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <span className="w-16 font-mono text-muted">{s.season}</span>
                  <span className="font-medium">{s.club?.name ?? "—"}</span>
                  {s.league && <span className="chip text-xs">{s.league.name}</span>}
                </div>
                <div className="flex items-center gap-4 text-muted">
                  <span className="tabular-nums">{s.matches} M · {s.sets} sets</span>
                  <span className="tabular-nums">{(s.points / (s.sets || 1)).toFixed(1)} pts/set</span>
                  {s.rating != null && <span className="font-display font-bold text-volt">{Math.round(s.rating)}</span>}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Career within tracked leagues. Club changes across seasons reflect transfers.</p>
        </section>
      )}

      {/* method note */}
      <section className="mt-6 card-elevated rounded-3xl p-5">
        <div className="flex gap-3">
          <Info className="h-5 w-5 shrink-0 text-azure" />
          <p className="text-sm text-muted">{t("methodNote")}</p>
        </div>
      </section>

      {/* scout notes */}
      <div className="mt-6">
        <ScoutNotes slug={p.slug} initial={notes} canUse={plan.features.scoutNotes} authed={!!account} />
      </div>

      {/* similar */}
      {similar.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">{t("similarTitle")}</h2>
            <Link href={`/players?position=${p.position}`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-volt">
              {t("seeAll")} <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {similar.slice(0, 4).map((s) => <PlayerCard key={s.slug} player={s} />)}
          </div>
        </section>
      )}
    </div>
  );
}
