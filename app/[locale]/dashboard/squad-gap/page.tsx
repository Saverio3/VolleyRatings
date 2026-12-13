import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAccount, getAccountPlan } from "@/lib/auth";
import { getClubById } from "@/lib/data";
import { getSquadGap } from "@/lib/analysis";
import { supabaseConfigured } from "@/lib/supabase/server";
import { Upsell } from "@/components/workspace/Upsell";
import { ClubPicker } from "@/components/workspace/ClubPicker";
import { positionMeta } from "@/lib/ui/scales";
import { Flag } from "@/components/ui/Flag";
import { RatingBadge } from "@/components/ui/RatingBadge";
import { FileDown, CheckCircle2, AlertTriangle, MinusCircle, XCircle } from "lucide-react";

export const metadata: Metadata = { title: "Squad gap analysis — VolleyRatings", robots: { index: false } };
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
  if (!plan.features.squadGapAnalysis) {
    return <Shell><Upsell feature="Squad gap analysis" tier="Club" /></Shell>;
  }

  const clubParam = Array.isArray(searchParams.club) ? searchParams.club[0] : searchParams.club;
  const clubSlug = clubParam ?? (account.affiliatedClubId ? (await getClubById(account.affiliatedClubId))?.slug : undefined);
  if (!clubSlug) {
    return (
      <Shell>
        <p className="mb-4 text-center text-muted">Choose a club to analyse its squad against league benchmarks.</p>
        <ClubPicker />
      </Shell>
    );
  }

  const gap = await getSquadGap(clubSlug);
  if (!gap.club) return <Shell><p className="text-center text-muted">Club not found.</p><div className="mt-4"><ClubPicker /></div></Shell>;
  const maxScale = 100;

  return (
    <Shell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Flag country={gap.club.country} className="!h-8 !w-11" />
          <div>
            <h2 className="font-display text-2xl font-bold">{gap.club.name}</h2>
            {gap.league && <Link href={`/leagues/${gap.league.slug}`} className="text-sm text-muted hover:text-volt">{gap.league.name}</Link>}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-surface2 px-4 py-2 text-center">
            <div className="text-xs text-muted">Squad avg</div>
            <div className="font-display text-xl font-bold tabular-nums">{gap.squadAvg ?? "–"}</div>
          </div>
          <div className="rounded-xl bg-surface2 px-4 py-2 text-center">
            <div className="text-xs text-muted">League avg</div>
            <div className="font-display text-xl font-bold tabular-nums">{gap.leagueAvg}</div>
          </div>
          <a href={`/api/report/squad-gap/${gap.club.slug}`} className="btn btn-primary h-10 px-4 text-sm"><FileDown className="h-4 w-4" /> Export PDF</a>
        </div>
      </div>

      <div className="space-y-3">
        {gap.positions.map((row) => {
          const s = STATUS[row.status];
          return (
            <div key={row.position} className="card rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-display text-lg font-bold" style={{ color: `rgb(${positionMeta[row.position].color})` }}>{positionMeta[row.position].full}</span>
                  <span className="text-sm text-muted">{row.depth} in squad</span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: `rgb(${s.color})` }}>
                  <s.Icon className="h-4 w-4" /> {s.label}
                  {row.gap != null && <span className="tabular-nums">({row.gap >= 0 ? "+" : ""}{row.gap})</span>}
                </span>
              </div>

              {/* club vs benchmark bars */}
              <div className="mt-4 space-y-2">
                <Bar label="Squad" value={row.clubAvg ?? 0} display={row.clubAvg ?? "none"} color="var(--volt)" max={maxScale} />
                <Bar label="League median" value={row.benchmark} display={row.benchmark} color="var(--muted)" max={maxScale} />
              </div>

              {(row.status === "weak" || row.status === "gap") && row.targets.length > 0 && (
                <div className="mt-4 border-t border-line pt-4">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Suggested targets</div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {row.targets.map((p) => (
                      <Link key={p.slug} href={`/players/${p.slug}`} className="card card-hover flex items-center gap-2 rounded-xl p-2.5 text-sm">
                        <RatingBadge rating={p.rating} size={34} />
                        <span className="min-w-0"><span className="block truncate font-medium">{p.name}</span><span className="flex items-center gap-1 truncate text-xs text-muted"><Flag country={p.club.country} /> {p.club.name}</span></span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-6 text-xs text-muted">Benchmarks are the league median rating for each position. Targets are higher-rated players in the same league not currently in the squad. Validated on 271 NCAA D1 teams: per-position ratings predict team win rate out-of-sample (R²=0.44), and every core position's strength tracks winning. Use this to spot where you sit below benchmark — overall quality matters more than any single gap.</p>
    </Shell>
  );
}

function Bar({ label, value, display, color, max }: { label: string; value: number; display: string | number; color: string; max: number }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-28 shrink-0 text-muted">{label}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface2">
        <div className="h-full rounded-full" style={{ width: `${Math.max(2, (value / max) * 100)}%`, background: `rgb(${color})` }} />
      </div>
      <span className="w-12 shrink-0 text-right font-semibold tabular-nums">{display}</span>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Squad gap analysis</h1>
      <p className="mb-6 mt-1 text-muted">Where a squad is strong, thin or exposed — with targets to fix it.</p>
      {children}
    </div>
  );
}
