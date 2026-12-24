"use client";

import { useMemo, useState } from "react";
import { Search, TrendingUp } from "lucide-react";
import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Link } from "@/i18n/navigation";
import type { Prospect, ProspectPoint } from "@/lib/data";

const tierColor = (t: string) => (t.startsWith("top") ? "rgb(var(--volt))" : t === "pro potential" ? "rgb(var(--azure))" : t === "fringe pro" ? "rgb(var(--amber))" : "rgb(var(--muted))");
function tc(s: string) { return s.replace(/\b([A-ZÀ-Þ][A-ZÀ-Þ'’-]{1,})\b/g, (w) => w[0] + w.slice(1).toLowerCase()); }

const POSITIONS = ["All", "OH", "OPP", "MB", "S", "L"] as const;
const POS_LABEL: Record<string, string> = { OH: "Outside", OPP: "Opposite", MB: "Middle", S: "Setter", L: "Libero" };
const TIER_LABEL: Record<string, string> = {
  "top-league potential": "Top-league", "pro potential": "Pro", "fringe pro": "Fringe", developmental: "Developmental",
};
const tierClass = (t: string) => (t.startsWith("top") ? "tier-high" : t === "pro potential" ? "tier-med" : "tier-low");

export function ProspectsClient({ prospects, cloud }: { prospects: Prospect[]; cloud: ProspectPoint[] }) {
  const [pos, setPos] = useState<string>("All");
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return prospects
      .filter((p) => (pos === "All" ? true : p.position === pos))
      .filter((p) => (needle ? p.name.toLowerCase().includes(needle) : true));
  }, [prospects, pos, q]);

  const cloudRows = useMemo(() => (pos === "All" ? cloud : cloud.filter((c) => c.position === pos)), [cloud, pos]);
  const chartData = useMemo(() => cloudRows.map((p) => ({ x: p.proOutlook, y: p.pTop * 100, tier: p.tier })), [cloudRows]);
  const tierDist = useMemo(() => {
    const order = ["top-league potential", "pro potential", "fringe pro", "developmental"];
    const counts: Record<string, number> = {};
    cloudRows.forEach((c) => { counts[c.tier] = (counts[c.tier] || 0) + 1; });
    const tot = cloudRows.length || 1;
    return order.map((t) => ({ tier: t, pct: Math.round((100 * (counts[t] || 0)) / tot) }));
  }, [cloudRows]);

  if (!prospects.length) {
    return (
      <div className="card-elevated grid place-items-center gap-2 p-16 text-center">
        <TrendingUp className="h-8 w-8 text-muted" />
        <p className="font-display text-lg font-bold">Prospect data is being connected</p>
        <p className="max-w-sm text-sm text-muted">The college→pro model is loaded in the database and will appear here shortly.</p>
      </div>
    );
  }

  return (
    <div>
      {/* Tier distribution */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tierDist.map((d) => (
          <div key={d.tier} className="card-elevated rounded-2xl p-4">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: tierColor(d.tier) }} />
              <span className="text-xs font-semibold text-muted">{TIER_LABEL[d.tier] ?? d.tier}</span>
            </div>
            <div className="num mt-1 font-display text-3xl font-extrabold">{d.pct}%</div>
          </div>
        ))}
      </div>

      {/* Outlook map */}
      {chartData.length > 3 && (
        <div className="card-elevated mb-6 rounded-2xl p-5">
          <h3 className="font-display text-base font-bold">Outlook map</h3>
          <p className="mb-2 text-xs text-muted">Each dot is a D1 prospect — pro likelihood (across) vs chance of reaching a top league (up). Colour = tier. Showing a representative sample{pos !== "All" ? ` of ${POS_LABEL[pos]}s` : ""}.</p>
          <div className="h-[320px] w-full">
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 8, right: 14, bottom: 26, left: 2 }}>
                <CartesianGrid stroke="rgb(var(--line))" strokeOpacity={0.5} />
                <XAxis type="number" dataKey="x" domain={[0, 100]} tick={{ fill: "rgb(var(--muted))", fontSize: 11 }} label={{ value: "Pro outlook", position: "insideBottom", offset: -14, fill: "rgb(var(--muted))", fontSize: 12 }} />
                <YAxis type="number" dataKey="y" domain={[0, 100]} tick={{ fill: "rgb(var(--muted))", fontSize: 11 }} label={{ value: "Top league %", angle: -90, position: "insideLeft", fill: "rgb(var(--muted))", fontSize: 12 }} />
                <ZAxis range={[42, 42]} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} content={({ active, payload }) =>
                  active && payload && payload[0] ? (
                    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-xl">
                      <div className="font-semibold">{TIER_LABEL[(payload[0].payload as any).tier] ?? (payload[0].payload as any).tier}</div>
                      <div className="text-muted">Outlook {Math.round((payload[0].payload as any).x)} · Top league {Math.round((payload[0].payload as any).y)}%</div>
                    </div>
                  ) : null} />
                <Scatter data={chartData}>
                  {chartData.map((d, i) => <Cell key={i} fill={tierColor(d.tier)} fillOpacity={0.85} />)}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {POSITIONS.map((p) => (
            <button
              key={p}
              onClick={() => setPos(p)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                pos === p ? "bg-volt text-[#06130B]" : "bg-surface2 text-muted hover:text-fg"
              }`}
            >
              {p === "All" ? "All" : POS_LABEL[p]}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 sm:w-72">
          <Search className="h-4 w-4 shrink-0 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search prospects…" className="w-full bg-transparent text-sm focus:outline-none" />
        </label>
      </div>

      {/* Header row (desktop) */}
      <div className="mt-6 hidden grid-cols-[2.5rem_1.6fr_5rem_1fr_6rem_1.4fr] items-center gap-3 px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-muted lg:grid">
        <span>#</span><span>Player</span><span>Now</span><span>Pro outlook</span><span className="text-center">Top league</span><span>Resembles</span>
      </div>

      <ol className="space-y-2 lg:space-y-1">
        {rows.map((p, i) => (
          <li key={p.slug || p.name}>
            <div className="card-elevated grid grid-cols-[2rem_1fr] items-center gap-3 p-3 lg:grid-cols-[2.5rem_1.6fr_5rem_1fr_6rem_1.4fr] lg:gap-3 lg:border-transparent lg:bg-transparent lg:p-3 lg:shadow-none lg:hover:bg-surface2 lg:rounded-xl">
              <span className="text-center font-display text-sm font-bold text-muted">{i + 1}</span>

              <div className="min-w-0">
                {p.slug ? (
                  <Link href={`/players/${p.slug}`} className="block truncate font-semibold hover:text-volt">{tc(p.name)}</Link>
                ) : (
                  <span className="block truncate font-semibold">{tc(p.name)}</span>
                )}
                <span className="text-xs text-muted">{POS_LABEL[p.position] ?? p.position}{p.year ? ` · class of ${p.year}` : ""}</span>
              </div>

              <div className="hidden lg:block">
                <span className="num font-display text-lg font-extrabold">{p.currentRating != null ? Math.round(p.currentRating) : "—"}</span>
              </div>

              {/* Pro outlook bar */}
              <div className="col-span-2 lg:col-span-1">
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface2">
                    <div className="h-full rounded-full bg-brand-gradient" style={{ width: `${Math.round(p.proOutlook)}%` }} />
                  </div>
                  <span className="num w-9 text-right text-xs font-semibold text-muted">{Math.round(p.proOutlook)}</span>
                </div>
                <span className={`tier ${tierClass(p.tier)} mt-1 inline-block lg:hidden`}>{TIER_LABEL[p.tier] ?? p.tier}</span>
              </div>

              <div className="hidden text-center lg:block">
                <span className="num text-sm font-semibold">{Math.round(p.pTop * 100)}%</span>
              </div>

              <div className="hidden min-w-0 lg:block">
                {p.similar.length ? (
                  <span className="truncate text-xs text-muted">{p.similar.slice(0, 2).map((s) => tc(s.name)).join(", ")}</span>
                ) : <span className="text-xs text-muted">—</span>}
              </div>
            </div>
          </li>
        ))}
      </ol>

      {!rows.length && <p className="py-12 text-center text-sm text-muted">No prospects match those filters.</p>}
    </div>
  );
}
