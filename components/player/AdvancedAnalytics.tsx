import { TrendingUp, Activity, Gauge, Trophy } from "lucide-react";

type S = { season: string; rating: number | null };

export function AdvancedAnalytics({
  seasons, percentile, leagueName, leagueStrength, position, proOutlook,
}: {
  seasons: S[]; percentile: number | null; leagueName: string;
  leagueStrength: number | null; position: string; proOutlook: number | null;
}) {
  const ratings = seasons.map((s) => s.rating).filter((r): r is number => r != null);
  if (ratings.length === 0) return null;

  const current = ratings[0];
  const peak = Math.max(...ratings);
  const low = Math.min(...ratings);
  // consistency: lower season-to-season spread → higher score
  let consistency: number | null = null;
  if (ratings.length >= 2) {
    const mean = ratings.reduce((a, b) => a + b, 0) / ratings.length;
    const sd = Math.sqrt(ratings.reduce((a, b) => a + (b - mean) ** 2, 0) / ratings.length);
    consistency = Math.round(Math.max(30, 100 - sd * 4));
  }
  const topPct = percentile != null ? Math.max(1, 100 - percentile) : null;

  const strength = leagueStrength ?? null;
  const compLabel = strength == null ? "—" : strength >= 1.08 ? "Elite" : strength >= 0.9 ? "Strong" : strength >= 0.7 ? "Competitive" : "Developing";
  const compPct = strength == null ? 0 : Math.round(Math.min(100, (strength / 1.2) * 100));

  return (
    <section className="mt-6 card-elevated rounded-3xl p-6">
      <div className="flex items-center gap-2">
        <Activity className="h-5 w-5 text-azure" />
        <h2 className="font-display text-lg font-bold">Advanced analytics</h2>
        <span className="tier tier-high">Player Pro</span>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* career arc */}
        <div className="rounded-2xl border border-line p-4">
          <div className="flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-wide text-muted"><Trophy className="h-3.5 w-3.5" /> Career VR</div>
          <div className="mt-2 flex items-end gap-3">
            <div><div className="font-display text-3xl font-extrabold text-volt">{Math.round(peak)}</div><div className="text-[0.7rem] text-muted">peak</div></div>
            <div className="pb-1 text-muted">·</div>
            <div><div className="font-display text-xl font-bold">{Math.round(current)}</div><div className="text-[0.7rem] text-muted">now</div></div>
            <div className="ml-auto pb-1 text-right"><div className="text-sm font-semibold text-muted">{Math.round(low)}</div><div className="text-[0.7rem] text-muted">low</div></div>
          </div>
        </div>

        {/* consistency */}
        <div className="rounded-2xl border border-line p-4">
          <div className="flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-wide text-muted"><Gauge className="h-3.5 w-3.5" /> Consistency</div>
          {consistency != null ? (
            <>
              <div className="mt-2 font-display text-3xl font-extrabold">{consistency}<span className="text-base text-muted">/100</span></div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full bg-brand-gradient" style={{ width: `${consistency}%` }} /></div>
              <p className="mt-1.5 text-[0.7rem] text-muted">Season-to-season stability of the rating.</p>
            </>
          ) : <p className="mt-2 text-sm text-muted">Needs 2+ seasons.</p>}
        </div>

        {/* competition level */}
        <div className="rounded-2xl border border-line p-4">
          <div className="flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-wide text-muted"><TrendingUp className="h-3.5 w-3.5" /> Competition level</div>
          <div className="mt-2 font-display text-2xl font-extrabold">{compLabel}</div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full bg-azure" style={{ width: `${compPct}%` }} /></div>
          <p className="mt-1.5 text-[0.7rem] text-muted">Strength of {leagueName}. The rating is already adjusted for this.</p>
        </div>

        {/* standing */}
        <div className="rounded-2xl border border-line p-4">
          <div className="flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-wide text-muted"><Trophy className="h-3.5 w-3.5" /> Standing</div>
          {topPct != null ? (
            <>
              <div className="mt-2 font-display text-3xl font-extrabold text-volt">Top {topPct}%</div>
              <p className="mt-1.5 text-[0.7rem] text-muted">of {position}s in {leagueName}.</p>
            </>
          ) : <p className="mt-2 text-sm text-muted">—</p>}
          {proOutlook != null && (
            <div className="mt-3 border-t border-line pt-2"><span className="text-[0.7rem] text-muted">Pro outlook </span><span className="font-display font-bold text-volt">{Math.round(proOutlook)}</span></div>
          )}
        </div>
      </div>
    </section>
  );
}
