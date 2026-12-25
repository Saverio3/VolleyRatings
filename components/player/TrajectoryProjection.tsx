"use client";
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ReferenceDot, ResponsiveContainer,
} from "recharts";
import { TrendingUp, TrendingDown, Minus, LineChart as LineIcon, ShieldCheck } from "lucide-react";
import type { Projection } from "@/lib/analytics/projection";

const toneClass: Record<string, string> = {
  volt: "tier-high", azure: "tier-med", amber: "tier-med", muted: "tier-low",
};

type Row = {
  age: number;
  obs: number | null;
  exp: number;
  proj: number | null;
  b80: [number, number] | null;
  b95: [number, number] | null;
};

function buildRows(p: Projection): Row[] {
  const expMap = new Map(p.expected.map((e) => [e.age, e.vr]));
  const obsMap = new Map(p.observed.map((o) => [o.age, o.vr]));
  const projMap = new Map(p.projection.map((pr) => [pr.age, pr]));
  const lastVr = p.observed[p.observed.length - 1].vr;
  const minAge = p.observed[0].age;
  const maxAge = p.projection[p.projection.length - 1].age;
  const rows: Row[] = [];
  for (let a = minAge; a <= maxAge; a++) {
    const pr = projMap.get(a);
    const anchor = a === p.currentAge;
    rows.push({
      age: a,
      obs: obsMap.get(a) ?? null,
      exp: expMap.get(a) ?? p.level,
      proj: pr ? pr.vr : anchor ? lastVr : null,
      b80: pr ? [pr.lo80, pr.hi80] : anchor ? [lastVr, lastVr] : null,
      b95: pr ? [pr.lo95, pr.hi95] : anchor ? [lastVr, lastVr] : null,
    });
  }
  return rows;
}

function Dot({ label, cls }: { label: string; cls: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[0.72rem] text-muted">
      <span className={`h-2.5 w-2.5 rounded-full ${cls}`} /> {label}
    </span>
  );
}

export function TrajectoryProjection({ p, playerName }: { p: Projection; playerName: string }) {
  const rows = buildRows(p);
  const d = p.headline;
  const up = d.delta > 0.5, down = d.delta < -0.5;
  const Icon = up ? TrendingUp : down ? TrendingDown : Minus;
  const deltaTone = up ? "text-volt" : down ? "text-amber" : "text-muted";

  return (
    <section className="mt-6 card-elevated relative overflow-hidden rounded-3xl p-6">
      <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-azure/10 blur-3xl" />
      <div className="flex flex-wrap items-center gap-2">
        <LineIcon className="h-5 w-5 text-azure" />
        <h2 className="font-display text-lg font-bold">Trajectory &amp; projection</h2>
        <span className="tier tier-high">Player Pro</span>
        <span className={`tier ${toneClass[p.verdict.tone]} ml-auto`}>{p.verdict.label}</span>
      </div>

      {/* headline readouts */}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line p-4">
          <div className="stat-label">Projected next {d.h} seasons</div>
          <div className={`mt-1 flex items-center gap-2 font-display text-3xl font-extrabold ${deltaTone}`}>
            <Icon className="h-6 w-6" />{d.delta > 0 ? "+" : ""}{d.delta}
          </div>
          <p className="mt-1.5 text-[0.72rem] text-muted">VR by age {p.currentAge + d.h}. 80% range {d.lo > 0 ? "+" : ""}{d.lo} to {d.hi > 0 ? "+" : ""}{d.hi}.</p>
        </div>
        <div className="rounded-2xl border border-line p-4">
          <div className="stat-label">Typical peak age</div>
          <div className="mt-1 font-display text-3xl font-extrabold">{p.peakAge}</div>
          <p className="mt-1.5 text-[0.72rem] text-muted">For this position. He is {p.currentAge}.</p>
        </div>
        <div className="rounded-2xl border border-line p-4">
          <div className="flex items-center gap-1.5 stat-label"><ShieldCheck className="h-3.5 w-3.5 text-volt" /> Model accuracy</div>
          <div className="mt-1 font-display text-3xl font-extrabold text-volt">±{p.mae}</div>
          <p className="mt-1.5 text-[0.72rem] text-muted">VR mean error, validated on {p.n.toLocaleString()} past projections.</p>
        </div>
      </div>

      {/* chart */}
      <div className="mt-5 h-[320px] w-full">
        <ResponsiveContainer>
          <ComposedChart data={rows} margin={{ top: 12, right: 16, bottom: 4, left: -8 }}>
            <defs>
              <linearGradient id="b95" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(var(--volt))" stopOpacity={0.14} />
                <stop offset="100%" stopColor="rgb(var(--volt))" stopOpacity={0.04} />
              </linearGradient>
              <linearGradient id="b80" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(var(--volt))" stopOpacity={0.32} />
                <stop offset="100%" stopColor="rgb(var(--volt))" stopOpacity={0.12} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgb(var(--line))" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="age" tick={{ fill: "rgb(var(--muted))", fontSize: 12 }} tickLine={false}
              axisLine={{ stroke: "rgb(var(--line))" }} label={{ value: "Age", position: "insideBottomRight", offset: -2, fill: "rgb(var(--muted))", fontSize: 11 }} />
            <YAxis tick={{ fill: "rgb(var(--muted))", fontSize: 12 }} tickLine={false} axisLine={false}
              width={44} domain={["dataMin - 6", "dataMax + 6"]} />
            <Tooltip
              contentStyle={{ background: "rgb(var(--surface))", border: "1px solid rgb(var(--line))", borderRadius: 12, fontSize: 12 }}
              labelStyle={{ color: "rgb(var(--fg))", fontWeight: 700 }}
              labelFormatter={(a) => `Age ${a}`}
              formatter={(v: any, name: string) => {
                if (name === "95% range" || name === "80% range") {
                  const arr = v as [number, number];
                  return [`${arr[0]} – ${arr[1]}`, name];
                }
                return [Math.round(v as number), name];
              }}
            />
            {/* confidence bands (range areas) */}
            <Area dataKey="b95" name="95% range" stroke="none" fill="url(#b95)" isAnimationActive={false} connectNulls />
            <Area dataKey="b80" name="80% range" stroke="none" fill="url(#b80)" isAnimationActive={false} connectNulls />
            {/* expected curve */}
            <Line dataKey="exp" name="Expected" stroke="rgb(var(--muted))" strokeWidth={1.5} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
            {/* projection */}
            <Line dataKey="proj" name="Projection" stroke="rgb(var(--azure))" strokeWidth={2.4} dot={{ r: 3, fill: "rgb(var(--azure))" }} connectNulls isAnimationActive={false} />
            {/* observed */}
            <Line dataKey="obs" name="Actual VR" stroke="rgb(var(--volt))" strokeWidth={2.4} dot={{ r: 3.5, fill: "rgb(var(--volt))", strokeWidth: 0 }} connectNulls isAnimationActive={false} />
            <ReferenceLine x={p.currentAge} stroke="rgb(var(--line))" strokeDasharray="2 3"
              label={{ value: "today", position: "top", fill: "rgb(var(--muted))", fontSize: 10 }} />
            {p.peakAge >= rows[0].age && p.peakAge <= rows[rows.length - 1].age && (
              <ReferenceDot x={p.peakAge} y={p.expected.find((e) => e.age === p.peakAge)?.vr ?? p.level}
                r={4} fill="rgb(var(--amber))" stroke="rgb(var(--surface))" strokeWidth={1.5} />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* legend + method note */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <Dot label="Actual VolleyRating" cls="bg-volt" />
        <Dot label="Projection" cls="bg-azure" />
        <Dot label="Expected for his level" cls="bg-muted" />
        <Dot label="80% / 95% range" cls="bg-volt/40" />
      </div>
      <p className="mt-3 border-t border-line pt-3 text-xs text-muted">
        Projection blends {playerName.split(" ")[0]}&apos;s own career with the position aging curve, shrunk for reliability.
        Bands are the model&apos;s real out-of-sample error — wide on purpose, because one season of volleyball is noisy. Honest beats confident.
      </p>
    </section>
  );
}
