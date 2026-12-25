// Player trajectory projection — empirical-Bayes aging model.
// VR_season ≈ level_player + f_position(age). Level is partial-pooled toward the
// position mean (shrinkage K). Bands are the empirical out-of-sample backtest error.
// Methodology + validation: claude/trajectory-projection-model-2026-12-25.md.
import {
  AGING_K, AGING_MU, AGING_CURVE, AGING_CURVE_ALL, AGING_PEAK, PROJ_BANDS, PROJ_MAE, PROJ_N,
} from "@/lib/config/aging";

export type ObsPoint = { age: number; vr: number };
export type ProjPoint = { age: number; vr: number; lo80: number; hi80: number; lo95: number; hi95: number };
export type Verdict = { label: string; tone: "volt" | "azure" | "amber" | "muted" };
export type Projection = {
  observed: ObsPoint[];
  expected: ObsPoint[];
  projection: ProjPoint[];
  peakAge: number;
  currentAge: number;
  level: number;
  verdict: Verdict;
  headline: { h: number; delta: number; lo: number; hi: number }; // projected change over h seasons
  mae: number;
  n: number;
};

type SeasonLike = { season: string; rating: number | null; sets?: number };

const r1 = (x: number) => Math.round(x * 10) / 10;
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;

function curveFor(pos: string): Record<number, number> {
  return AGING_CURVE[pos] ?? AGING_CURVE_ALL;
}
// linear-interpolated, flat-extrapolated lookup of the aging curve
function fval(tbl: Record<number, number>, age: number): number {
  const ks = Object.keys(tbl).map(Number).sort((a, b) => a - b);
  if (age <= ks[0]) return tbl[ks[0]];
  if (age >= ks[ks.length - 1]) return tbl[ks[ks.length - 1]];
  if (tbl[age] != null) return tbl[age];
  let lo = ks[0], hi = ks[ks.length - 1];
  for (const k of ks) { if (k < age && k > lo) lo = k; if (k > age && k < hi) hi = k; }
  const t = (age - lo) / (hi - lo);
  return tbl[lo] * (1 - t) + tbl[hi] * t;
}

/**
 * Build a player's trajectory + forward projection. Needs a birth date and at
 * least one rated season. Returns null when it can't project honestly.
 */
export function computeProjection(
  seasons: SeasonLike[],
  dob: string | null,
  position: string,
): Projection | null {
  if (!dob) return null;
  const by = new Date(dob).getFullYear();
  if (!by || isNaN(by)) return null;

  // Collapse to one playing-time-weighted rating per age (a season can span league + cup).
  const agg = new Map<number, { s: number; w: number }>();
  for (const ss of seasons) {
    if (ss.rating == null) continue;
    const yr = parseInt(String(ss.season).slice(0, 4), 10);
    if (!yr) continue;
    const age = yr - by;
    if (age < 15 || age > 42) continue;
    const w = Math.max(ss.sets ?? 0, 1);
    const cur = agg.get(age) ?? { s: 0, w: 0 };
    cur.s += ss.rating * w; cur.w += w;
    agg.set(age, cur);
  }
  const observed: ObsPoint[] = [...agg.entries()]
    .map(([age, v]) => ({ age, vr: v.s / v.w }))
    .sort((a, b) => a.age - b.age);
  if (observed.length < 1) return null;

  const tbl = curveFor(position);
  const resid = observed.map((o) => o.vr - fval(tbl, o.age));
  const n = resid.length;
  const mu = AGING_MU[position] ?? 0;
  const level = (n * mean(resid) + AGING_K * mu) / (n + AGING_K);

  const lastAge = observed[observed.length - 1].age;
  const lastVr = observed[observed.length - 1].vr;
  const minAge = observed[0].age;

  const expected: ObsPoint[] = [];
  for (let a = minAge; a <= lastAge + 4; a++) expected.push({ age: a, vr: r1(level + fval(tbl, a)) });

  const projection: ProjPoint[] = [];
  for (let h = 1; h <= 4; h++) {
    const a = lastAge + h;
    const vr = level + fval(tbl, a);
    const b = PROJ_BANDS[h];
    projection.push({
      age: a, vr: r1(vr),
      lo80: r1(vr - b.p90), hi80: r1(vr - b.p10),
      lo95: r1(vr - b.p97_5), hi95: r1(vr - b.p2_5),
    });
  }

  const peakAge = AGING_PEAK[position] ?? AGING_PEAK.ALL;
  const slope = fval(tbl, lastAge + 1) - fval(tbl, lastAge);
  let verdict: Verdict;
  if (lastAge < peakAge - 1 && slope > 0.3) verdict = { label: "Still developing", tone: "volt" };
  else if (Math.abs(lastAge - peakAge) <= 1 || Math.abs(slope) <= 0.3) verdict = { label: "At peak", tone: "azure" };
  else if (lastAge > peakAge) verdict = { label: "Past peak — gradual decline", tone: "amber" };
  else verdict = { label: "Approaching peak", tone: "azure" };

  const H = 3;
  const vrH = level + fval(tbl, lastAge + H);
  const bH = PROJ_BANDS[H];
  const headline = {
    h: H,
    delta: r1(vrH - lastVr),
    lo: r1(vrH - bH.p90 - lastVr),
    hi: r1(vrH - bH.p10 - lastVr),
  };

  return {
    observed: observed.map((o) => ({ age: o.age, vr: r1(o.vr) })),
    expected, projection, peakAge, currentAge: lastAge, level: r1(level),
    verdict, headline, mae: PROJ_MAE, n: PROJ_N,
  };
}
