import "server-only";
import { seedStore } from "@/lib/data/seed";
import type { Player, Position } from "@/lib/data/types";

/**
 * Squad analysis engine — calibrated on the NCAA D1 women's 2026 accuracy pilot
 * (271 teams, see claude/squad-gap-accuracy-pilot). Methods:
 *  1. position weights  = each position's win-rate correlation, normalised
 *  2. win-impact model   = winrate ≈ INTERCEPT + SLOPE · composite  (R²≈0.46, CV R²≈0.44)
 *  3. league percentile  benchmarking per position (richer than ±median)
 *  4. target uplift       = Δrating · weight · SLOPE  (expected win-rate points added)
 *  5. depth risk          = positions thinner than their formation requirement
 */
export const POSITION_WEIGHTS: Record<"OH" | "OPP" | "MB" | "S", number> =
  { OH: 0.271, OPP: 0.240, MB: 0.279, S: 0.210 };
export const WIN_SLOPE = 0.01135;     // win-rate per composite rating point
export const WIN_INTERCEPT = -0.0919;
export const PILOT = { teams: 271, r2: 0.46, cvR2: 0.44 };

const FORMATION: Record<Position, number> = { OH: 2, OPP: 1, MB: 2, S: 1, L: 1, DS: 0 };
const CORE: ("OH" | "OPP" | "MB" | "S")[] = ["OH", "OPP", "MB", "S"];
const vol = (p: Player) => p.stats.attempts + p.stats.digs + p.stats.receptions + p.stats.blocks + p.stats.aces;
const median = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pctOf = (xs: number[], v: number) => (xs.length ? Math.round((xs.filter((x) => x <= v).length / xs.length) * 100) : 0);

type Strengths = Partial<Record<Position, number>>;
function teamStrengths(roster: Player[]): { strengths: Strengths; depth: Record<string, number> } {
  const byPos: Record<string, Player[]> = {};
  for (const p of roster) (byPos[p.position] ??= []).push(p);
  const strengths: Strengths = {}; const depth: Record<string, number> = {};
  for (const pos of Object.keys(FORMATION) as Position[]) {
    const k = FORMATION[pos]; if (!k) continue;
    const starters = (byPos[pos] ?? []).sort((a, b) => vol(b) - vol(a)).slice(0, k);
    depth[pos] = (byPos[pos] ?? []).length;
    if (starters.length) strengths[pos] = starters.reduce((s, p) => s + (p.rating ?? 0), 0) / starters.length;
  }
  return { strengths, depth };
}
function composite(st: Strengths): number | null {
  const present = CORE.filter((p) => st[p] != null);
  if (!present.length) return null;
  const wsum = present.reduce((s, p) => s + POSITION_WEIGHTS[p], 0);
  return present.reduce((s, p) => s + (POSITION_WEIGHTS[p] / wsum) * (st[p] as number), 0);
}

export type PositionRow = {
  position: Position; clubAvg: number | null; depth: number;
  leagueMedian: number; leaguePercentile: number; // where the club sits in the league at this pos
  status: "strong" | "ok" | "weak" | "gap";
  winImpactToMedian: number; // expected +win-rate points from reaching league median
  depthRisk: boolean;
  targets: { player: Player; uplift: number }[]; // uplift = expected +win-rate points
};
export type SquadGap = {
  club: { slug: string; name: string; country: string } | null;
  league: { slug: string; name: string } | null;
  composite: number | null;
  compositePercentile: number;
  projectedWinRate: number | null;
  biggestOpportunity: Position | null;
  positions: PositionRow[];
  pilot: typeof PILOT;
};

export async function getSquadGap(clubSlug: string): Promise<SquadGap> {
  const club = seedStore.club(clubSlug);
  if (!club) return { club: null, league: null, composite: null, compositePercentile: 0, projectedWinRate: null, biggestOpportunity: null, positions: [], pilot: PILOT };
  const league = seedStore.league(club.leagueSlug);
  const pool = seedStore.byLeague(club.leagueSlug);

  // group league by club → strengths, for percentile distributions
  const rostersByClub: Record<string, Player[]> = {};
  for (const p of pool) (rostersByClub[p.club.slug] ??= []).push(p);
  const leagueStrengths = Object.entries(rostersByClub).map(([slug, r]) => ({ slug, ...teamStrengths(r) }));
  const leagueComposites = leagueStrengths.map((t) => composite(t.strengths)).filter((x): x is number => x != null);

  const mine = teamStrengths(rostersByClub[clubSlug] ?? []);
  const myComposite = composite(mine.strengths);

  const rows: PositionRow[] = CORE.map((pos) => {
    const clubAvg = mine.strengths[pos] ?? null;
    const dist = leagueStrengths.map((t) => t.strengths[pos]).filter((x): x is number => x != null);
    const leagueMedian = Math.round(median(dist));
    const leaguePercentile = clubAvg == null ? 0 : pctOf(dist, clubAvg);
    const depth = mine.depth[pos] ?? 0;
    const need = FORMATION[pos];
    const depthRisk = depth < need;

    let status: PositionRow["status"];
    if (depth < need) status = "gap";
    else if (leaguePercentile >= 65) status = "strong";
    else if (leaguePercentile >= 40) status = "ok";
    else status = "weak";

    const toMedian = clubAvg == null ? leagueMedian : Math.max(0, leagueMedian - clubAvg);
    const winImpactToMedian = +(WIN_SLOPE * POSITION_WEIGHTS[pos] * toMedian * 100).toFixed(1);

    const owned = new Set((rostersByClub[clubSlug] ?? []).filter((p) => p.position === pos).map((p) => p.slug));
    const bar = clubAvg ?? leagueMedian;
    const targets = pool
      .filter((p) => p.position === pos && !owned.has(p.slug) && (p.rating ?? 0) > bar)
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
      .slice(0, 4)
      .map((p) => ({ player: p, uplift: +(WIN_SLOPE * POSITION_WEIGHTS[pos] * ((p.rating ?? 0) - bar) * 100).toFixed(1) }));

    return { position: pos, clubAvg: clubAvg == null ? null : Math.round(clubAvg), depth, leagueMedian, leaguePercentile, status, winImpactToMedian, depthRisk, targets };
  });

  const biggest = [...rows].sort((a, b) => b.winImpactToMedian - a.winImpactToMedian)[0];
  const projected = myComposite == null ? null : Math.max(0, Math.min(1, WIN_INTERCEPT + WIN_SLOPE * myComposite));

  return {
    club: { slug: club.slug, name: club.name, country: club.country },
    league: league ? { slug: league.slug, name: league.name } : null,
    composite: myComposite == null ? null : Math.round(myComposite),
    compositePercentile: myComposite == null ? 0 : pctOf(leagueComposites, myComposite),
    projectedWinRate: projected,
    biggestOpportunity: biggest && biggest.winImpactToMedian > 0 ? biggest.position : null,
    positions: rows,
    pilot: PILOT,
  };
}
