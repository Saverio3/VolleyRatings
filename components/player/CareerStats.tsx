"use client";
import { useMemo, useState } from "react";
import { ChevronDown, ArrowRightLeft, TrendingUp } from "lucide-react";
import { ProfileBars, type RadarDatum } from "./ProfileBars";

type S = {
  season: string; rating: number | null; ratingLow: number | null; ratingHigh: number | null;
  matches: number; sets: number; kills: number; attackErrors: number; attempts: number;
  blocks: number; aces: number; serveErrors: number; receptions: number;
  hitPct: number | null; receptionExc: number | null; digs: number | null; points: number;
  raw: Record<string, any> | null; club: { slug: string; name: string } | null;
  league: { slug: string; name: string } | null;
};

const keyOf = (s: S) => `${s.league?.slug ?? "x"}-${s.season}`;
const lname = (s: S) => s.league?.name ?? "Other";
function pctFromRaw(v: any): number | null {
  if (v == null) return null;
  const n = parseFloat(String(v).replace("%", ""));
  return isNaN(n) ? null : n / 100;
}

/** Tiny inline VR trend sparkline (oldest → newest). */
function Sparkline({ seasons }: { seasons: S[] }) {
  const pts = useMemo(
    () => seasons.filter((s) => s.rating != null).map((s) => ({ season: s.season, r: s.rating as number })).reverse(),
    [seasons]
  );
  if (pts.length < 2) return null;
  const w = 132, h = 40, pad = 4;
  const rs = pts.map((p) => p.r);
  const min = Math.min(...rs), max = Math.max(...rs), span = max - min || 1;
  const x = (i: number) => pad + (i * (w - 2 * pad)) / (pts.length - 1);
  const y = (r: number) => h - pad - ((r - min) / span) * (h - 2 * pad);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.r).toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1], first = pts[0];
  const up = last.r >= first.r;
  return (
    <div className="flex items-center gap-2" title={`VR ${first.season}: ${Math.round(first.r)} → ${last.season}: ${Math.round(last.r)}`}>
      <div className="flex items-center gap-1 text-[0.7rem] font-semibold uppercase tracking-wide text-muted">
        <TrendingUp className="h-3.5 w-3.5" /> VR trend
      </div>
      <svg width={w} height={h} className="overflow-visible">
        <path d={d} fill="none" stroke={up ? "rgb(var(--volt))" : "rgb(var(--amber))"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={x(pts.length - 1)} cy={y(last.r)} r="3" fill={up ? "rgb(var(--volt))" : "rgb(var(--amber))"} />
      </svg>
    </div>
  );
}

export function CareerStats({
  seasons, radar, cohortSize, leagueName, positionLabel,
}: {
  seasons: S[]; radar: RadarDatum[]; cohortSize: number; leagueName: string; positionLabel: string;
}) {
  const [selKey, setSelKey] = useState(seasons[0] ? keyOf(seasons[0]) : "");
  const [perSet, setPerSet] = useState(false);
  const [open, setOpen] = useState(false);

  // seasons grouped by season label (newest-first), each with its competitions
  const groups = useMemo(() => {
    const out: { season: string; entries: S[] }[] = [];
    for (const ss of seasons) {
      const g = out.find((o) => o.season === ss.season);
      if (g) g.entries.push(ss);
      else out.push({ season: ss.season, entries: [ss] });
    }
    return out;
  }, [seasons]);

  if (!seasons.length) return null;

  const s = seasons.find((x) => keyOf(x) === selKey) ?? seasons[0];
  const sets = s.sets || 0;
  const raw = s.raw || {};
  const clubOf = (g: { entries: S[] }) => g.entries.find((e) => e.club)?.club?.name ?? null;

  const num = (v: number | null | undefined) =>
    v == null ? "—" : perSet ? (sets ? (v / sets).toFixed(2) : "—") : String(Math.round(v));
  const pct = (v: number | null) => (v == null ? "—" : (v * 100).toFixed(1) + "%");
  const serveTotal = ["s_err", "s_ex", "s_half", "s_neg", "s_pos", "s_ace"].reduce((a, k) => a + (Number(raw[k]) || 0), 0);
  const hitPctEff = s.hitPct ?? (s.attempts ? (s.kills - s.attackErrors) / s.attempts : null);

  const statGroups: { title: string; accent: string; rows: [string, string][] }[] = [
    { title: "Attack", accent: "var(--volt)", rows: [["Kills", num(s.kills)], ["Hitting %", pct(hitPctEff)], ["Errors", num(s.attackErrors)], ["Blocked", num(Number(raw.a_blocked) || 0)], ["Attempts", num(s.attempts)]] },
    { title: "Serve", accent: "var(--azure)", rows: [["Aces", num(s.aces)], ["Errors", num(s.serveErrors)], ["Total serves", num(serveTotal)]] },
    { title: "Reception", accent: "var(--mint, #22E1B4)", rows: [["Total", num(s.receptions)], ["Positive %", pct(pctFromRaw(raw.r_pos_pct))], ["Excellent %", pct(s.receptionExc)]] },
    { title: "Block & Dig", accent: "var(--amber)", rows: [["Block points", num(s.blocks)], ["Digs", s.digs == null ? "—" : num(s.digs)]] },
  ];
  const header: [string, string][] = [
    ["Matches", String(s.matches || "—")], ["Sets", String(s.sets || "—")],
    ["Points", num(s.points)], ["Pts/set", sets ? (s.points / sets).toFixed(2) : "—"],
  ];
  const selLabel = `${s.season} · ${lname(s)}`;

  return (
    <>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        {/* Skill profile */}
        <section className="card-elevated rounded-3xl p-6">
          <h2 className="mb-1 font-display text-lg font-bold">Skill profile</h2>
          <p className="mb-4 text-sm text-muted">{cohortSize >= 10 ? `Percentile vs ${cohortSize} ${positionLabel} players in ${leagueName}` : "Percentile within position"}</p>
          <ProfileBars data={radar} />
        </section>

        {/* Season detail */}
        <section className="card-elevated rounded-3xl p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold">Season stats</h2>
            <div className="flex items-center gap-3">
              <Sparkline seasons={seasons} />
              <div className="inline-flex rounded-full bg-surface2 p-0.5 text-sm">
                <button onClick={() => setPerSet(false)} className={`rounded-full px-3 py-1 ${!perSet ? "bg-volt text-black font-semibold" : "text-muted"}`}>Total</button>
                <button onClick={() => setPerSet(true)} className={`rounded-full px-3 py-1 ${perSet ? "bg-volt text-black font-semibold" : "text-muted"}`}>Per set</button>
              </div>
            </div>
          </div>

          {/* combined season · competition dropdown */}
          <div className="relative mb-5">
            <button onClick={() => setOpen((o) => !o)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-line bg-surface2 px-4 py-2.5 text-left text-sm font-semibold hover:border-volt/50">
              <span>{selLabel}</span>
              <ChevronDown className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
                <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-72 overflow-auto rounded-xl border border-line bg-surface p-1 shadow-2xl">
                  {seasons.map((ss) => {
                    const k = keyOf(ss);
                    return (
                      <button key={k} onClick={() => { setSelKey(k); setOpen(false); }}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm ${k === selKey ? "bg-volt/15 text-volt" : "hover:bg-surface2"}`}>
                        <span><span className="font-semibold">{ss.season}</span> <span className="text-muted">· {lname(ss)}</span></span>
                        <span className={`font-display text-sm font-bold ${ss.rating != null ? "text-volt" : "text-muted"}`}>{ss.rating != null ? Math.round(ss.rating) : "—"}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* headline */}
          <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            {s.rating != null && (
              <span className="inline-flex items-center gap-1.5">
                <span className="font-display text-2xl font-bold text-volt">{Math.round(s.rating)}</span>
                <span className="text-muted">rating{s.club ? ` · ${s.club.name}` : ""}</span>
              </span>
            )}
            {header.map(([k, v]) => (
              <span key={k} className="text-muted"><span className="font-semibold text-fg">{v}</span> {k.toLowerCase()}</span>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {statGroups.map((g) => (
              <div key={g.title} className="rounded-2xl border border-line/60 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: g.accent }} />
                  <h3 className="font-display text-sm font-bold uppercase tracking-wide">{g.title}</h3>
                </div>
                <dl className="space-y-1.5">
                  {g.rows.map(([label, val]) => (
                    <div key={label} className="flex items-baseline justify-between gap-3">
                      <dt className="text-sm text-muted">{label}</dt>
                      <dd className="font-mono text-sm font-semibold tabular-nums">{val}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>

          <p className="mt-4 text-xs text-muted">
            {(s.league?.slug ?? "").startsWith("cev-")
              ? "Source: CEV European Cups. No attack-attempt data in this feed, so hitting % is unavailable."
              : "Source: DataProject league stats. Digs aren’t collected in this feed (shown as “—”)."}
            {perSet ? " Per-set = total ÷ sets played." : ""}
          </p>
        </section>
      </div>

      {/* Career — grouped by season */}
      <section className="mt-6 card-elevated overflow-hidden rounded-3xl">
        <div className="flex items-center justify-between p-6 pb-3">
          <h2 className="font-display text-lg font-bold">Career history</h2>
          <span className="text-xs text-muted">{groups.length} season{groups.length > 1 ? "s" : ""} · {seasons.length} competitions tracked</span>
        </div>
        <div className="grid grid-cols-[1fr_auto_4rem] gap-3 border-y border-line px-6 py-2.5 text-xs font-semibold text-muted sm:grid-cols-[6rem_1fr_7rem_5rem_4rem]">
          <span>Season</span><span className="hidden sm:block">Club</span><span className="hidden sm:block">Competition</span><span className="hidden text-right sm:block">Pts/set</span><span className="text-right">VR</span>
        </div>
        {groups.map((g, gi) => {
          const club = clubOf(g);
          const prevClub = gi < groups.length - 1 ? clubOf(groups[gi + 1]) : null;
          const transferred = prevClub != null && club != null && club !== prevClub;
          return (
            <div key={g.season} className="border-b border-line last:border-0">
              {/* season group header */}
              <div className="flex items-center gap-2 bg-surface2/40 px-6 py-2">
                <span className="font-mono text-sm font-semibold text-fg">{g.season}</span>
                {club && <span className="truncate text-sm text-muted">· {club}</span>}
                {transferred && (
                  <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-azure/15 px-2 py-0.5 text-[0.65rem] font-semibold text-azure">
                    <ArrowRightLeft className="h-3 w-3" /> transfer
                  </span>
                )}
              </div>
              {/* competitions in the season */}
              {g.entries.map((e) => {
                const ppset = (e.points / (e.sets || 1)).toFixed(1);
                const active = keyOf(e) === selKey;
                return (
                  <button key={keyOf(e)} onClick={() => setSelKey(keyOf(e))}
                    className={`grid w-full grid-cols-[1fr_auto_4rem] items-center gap-3 px-6 py-2.5 text-left transition-colors sm:grid-cols-[6rem_1fr_7rem_5rem_4rem] ${active ? "bg-volt/10" : "hover:bg-surface2/60"}`}>
                    <span className={`truncate text-sm sm:order-2 ${active ? "text-volt" : "text-fg"}`}>{e.club?.name ?? "—"}<span className="block text-xs text-muted sm:hidden">{lname(e)}</span></span>
                    <span className="hidden truncate text-sm text-muted sm:order-1 sm:block" />
                    <span className="hidden truncate text-sm text-muted sm:order-3 sm:block">{lname(e)}</span>
                    <span className="hidden text-right text-sm tabular-nums text-muted sm:order-4 sm:block">{ppset}</span>
                    <span className={`text-right font-display font-extrabold sm:order-5 ${e.rating != null ? "text-volt" : "text-muted"}`}>{e.rating != null ? Math.round(e.rating) : "—"}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
        <p className="px-6 py-3 text-xs text-muted">Grouped by season — a row per competition (league + European cups). Tap a row to load its full stats above. Club changes between seasons are marked as transfers.</p>
      </section>
    </>
  );
}
