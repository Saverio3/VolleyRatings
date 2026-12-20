import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAccount, getAccountPlan } from "@/lib/auth";
import { getClubById } from "@/lib/data";
import { getSquadGap, PILOT } from "@/lib/analysis";
import { supabaseConfigured } from "@/lib/supabase/server";
import { Upsell } from "@/components/workspace/Upsell";
import { ClubPicker } from "@/components/workspace/ClubPicker";
import { positionMeta } from "@/lib/ui/scales";
import { Flag } from "@/components/ui/Flag";
import { RatingBadge } from "@/components/ui/RatingBadge";
import { SquadRadar } from "@/components/workspace/SquadRadar";
import { FileDown, CheckCircle2, AlertTriangle, MinusCircle, XCircle, TrendingUp, ShieldAlert, Trophy } from "lucide-react";

export const metadata: Metadata = { title: "Squad analysis — VolleyRatings", robots: { index: false } };
type SP = Record<string, string | string[] | undefined>;

const STATUS = {
  strong: { label: "Strong", color: "var(--volt)", Icon: CheckCircle2 },
  ok: { label: "Adequate", color: "var(--azure)", Icon: MinusCircle },
  weak: { label: "Below par", color: "var(--amber)", Icon: AlertTriangle },
  gap: { label: "Gap", color: "var(--danger)", Icon: XCircle },
} as const;

export default async function SquadGapPage({ params, searchParams }: { params: { locale: string }; searchParams: SP }) {
  setRequestLocale(params.locale);
  if (!supabaseConfigured()) redirect("/");
  const account = await getAccount();
  if (!account) redirect("/login");
  const plan = await getAccountPlan();
  if (!plan.features.squadGapAnalysis) return <Shell><Upsell feature="Squad analysis" tier="Club" /></Shell>;

  const clubParam = Array.isArray(searchParams.club) ? searchParams.club[0] : searchParams.club;
  const clubSlug = clubParam ?? (account.affiliatedClubId ? (await getClubById(account.affiliatedClubId))?.slug : undefined);
  if (!clubSlug) {
    return <Shell><p className="mb-4 text-center text-muted">Choose a club to analyse against league benchmarks.</p><ClubPicker /></Shell>;
  }

  const g = await getSquadGap(clubSlug);
  if (!g.club) return <Shell><p className="text-center text-muted">Club not found.</p><div className="mt-4"><ClubPicker /></div></Shell>;
  const risks = g.positions.filter((p) => p.depthRisk);

  return (
    <Shell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Flag country={g.club.country} className="!h-8 !w-11" />
          <div>
            <h2 className="font-display text-2xl font-bold">{g.club.name}</h2>
            {g.league && <Link href={`/leagues/${g.league.slug}`} className="text-sm text-muted hover:text-volt">{g.league.name}</Link>}
          </div>
        </div>
        <a href={`/api/report/squad-gap/${g.club.slug}`} className="btn btn-primary h-10 px-4 text-sm"><FileDown className="h-4 w-4" /> Export PDF</a>
      </div>

      {/* headline metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-elevated rounded-2xl p-5">
          <div className="text-xs uppercase tracking-wide text-muted">Squad score</div>
          <div className="mt-1 flex items-end gap-2">
            <span className="font-display text-4xl font-extrabold tabular-nums">{g.composite ?? "–"}</span>
            <span className="mb-1 text-sm text-muted">/ 100</span>
          </div>
          <div className="mt-1 text-sm text-muted">{g.compositePercentile}th percentile in league</div>
        </div>
        <div className="card-elevated rounded-2xl p-5">
          <div className="text-xs uppercase tracking-wide text-muted">Projected win rate</div>
          <div className="mt-1 font-display text-4xl font-extrabold tabular-nums">{g.projectedWinRate != null ? `${Math.round(g.projectedWinRate * 100)}%` : "–"}</div>
          <div className="mt-1 text-sm text-muted">from squad score (model)</div>
        </div>
        <div className="card-elevated rounded-2xl p-5">
          <div className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted"><Trophy className="h-3.5 w-3.5" /> Biggest opportunity</div>
          {g.biggestOpportunity ? (
            <>
              <div className="mt-1 font-display text-2xl font-bold" style={{ color: `rgb(${positionMeta[g.biggestOpportunity].color})` }}>{positionMeta[g.biggestOpportunity].full}</div>
              <div className="mt-1 text-sm text-muted">+{g.positions.find((p) => p.position === g.biggestOpportunity)?.winImpactToMedian}pp win rate to league median</div>
            </>
          ) : <div className="mt-1 text-sm text-muted">Squad at or above median everywhere.</div>}
        </div>
      </div>

      {risks.length > 0 && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm">
          <ShieldAlert className="h-4 w-4 shrink-0 text-danger" />
          <span><strong className="text-fg">Depth risk:</strong> thin cover at {risks.map((r) => positionMeta[r.position].full).join(", ")} — one injury from a hole.</span>
        </div>
      )}

      {/* position-strength radar */}
      <div className="mt-4 card-elevated rounded-2xl p-5">
        <h3 className="font-display text-base font-bold">Position strength vs league</h3>
        <p className="mb-1 text-xs text-muted">Starter average rating per position, against the league median.</p>
        <SquadRadar data={g.positions.map((r) => ({ position: r.position, squad: r.clubAvg ?? 0, median: r.leagueMedian }))} />
      </div>

      {/* per-position */}
      <div className="mt-6 space-y-3">
        {g.positions.map((row) => {
          const s = STATUS[row.status];
          return (
            <div key={row.position} className="card-elevated rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-display text-lg font-bold" style={{ color: `rgb(${positionMeta[row.position].color})` }}>{positionMeta[row.position].full}</span>
                  <span className="text-sm text-muted">{row.depth} in squad{row.depthRisk && <span className="text-danger"> · thin</span>}</span>
                </div>
                <div className="flex items-center gap-4">
                  {row.winImpactToMedian > 0 && (
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-volt"><TrendingUp className="h-4 w-4" /> +{row.winImpactToMedian}pp</span>
                  )}
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: `rgb(${s.color})` }}><s.Icon className="h-4 w-4" /> {s.label}</span>
                </div>
              </div>

              {/* league percentile bar with median marker */}
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs text-muted">
                  <span>League position: <span className="font-semibold text-fg">{row.leaguePercentile}th pct</span></span>
                  <span>Squad {row.clubAvg ?? "–"} · median {row.leagueMedian}</span>
                </div>
                <div className="relative h-2.5 rounded-full bg-surface2">
                  <div className="h-full rounded-full" style={{ width: `${Math.max(2, row.leaguePercentile)}%`, background: `rgb(${s.color})` }} />
                  <div className="absolute top-1/2 h-4 w-0.5 -translate-y-1/2 bg-muted" style={{ left: "50%" }} title="league median" />
                </div>
              </div>

              {row.targets.length > 0 && (
                <div className="mt-4 border-t border-line pt-4">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Targets — ranked by projected win-rate uplift</div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {row.targets.map(({ player: p, uplift }) => (
                      <Link key={p.slug} href={`/players/${p.slug}`} className="card-elevated hover-lift flex items-center gap-2 rounded-xl p-2.5 text-sm">
                        <RatingBadge rating={p.rating} size={34} />
                        <span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.name}</span><span className="flex items-center gap-1 truncate text-xs text-muted"><Flag country={p.club.country} /> {p.club.name}</span></span>
                        {uplift > 0 && <span className="shrink-0 rounded-md bg-volt/10 px-1.5 py-0.5 text-xs font-bold text-volt">+{uplift}pp</span>}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-6 text-xs text-muted">
        Position weights and the win-impact model are calibrated on the NCAA D1 women's accuracy pilot
        ({PILOT.teams} teams; ratings predict team win rate out-of-sample at R²={PILOT.cvR2}). "+pp" = expected
        percentage-point gain in season win rate. Squad quality drives results more than any single gap — treat
        these as where investment pays off most, not a weakest-link verdict.
      </p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Squad analysis</h1>
      <p className="mb-6 mt-1 text-muted">Squad score, league benchmarks, and where new signings add the most wins.</p>
      {children}
    </div>
  );
}
