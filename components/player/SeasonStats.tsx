"use client";
import { useState } from "react";

type S = {
  season: string; rating: number | null; ratingLow: number | null; ratingHigh: number | null;
  matches: number; sets: number; kills: number; attackErrors: number; attempts: number;
  blocks: number; aces: number; serveErrors: number; receptions: number;
  hitPct: number | null; receptionExc: number | null; digs: number | null; points: number;
  raw: Record<string, any> | null; club: { slug: string; name: string } | null;
  league: { slug: string; name: string } | null;
};

function pctFromRaw(v: any): number | null {
  if (v == null) return null;
  const n = parseFloat(String(v).replace("%", ""));
  return isNaN(n) ? null : n / 100;
}

const LKEY = (s: S) => s.league?.slug ?? "__none";
const LNAME = (s: S) => s.league?.name ?? "Other";

export function SeasonStats({ seasons }: { seasons: S[] }) {
  // Distinct competitions (leagues + CEV cups), in order of first appearance (seasons are newest-first).
  const leagues: { slug: string; name: string }[] = [];
  for (const ss of seasons) {
    const k = LKEY(ss);
    if (!leagues.some((l) => l.slug === k)) leagues.push({ slug: k, name: LNAME(ss) });
  }
  const [leagueKey, setLeagueKey] = useState(leagues[0]?.slug ?? "__none");
  const [i, setI] = useState(0);
  const [perSet, setPerSet] = useState(false);
  if (!seasons.length) return null;

  const filtered = seasons.filter((ss) => LKEY(ss) === leagueKey);
  const safeI = Math.min(i, Math.max(0, filtered.length - 1));
  const s = filtered[safeI] ?? seasons[0];
  const sets = s.sets || 0;
  const raw = s.raw || {};
  const pickLeague = (k: string) => { setLeagueKey(k); setI(0); };

  const num = (v: number | null | undefined) =>
    v == null ? "—" : perSet ? (sets ? (v / sets).toFixed(2) : "—") : String(Math.round(v));
  const pct = (v: number | null) => (v == null ? "—" : (v * 100).toFixed(1) + "%");
  const serveTotal = ["s_err", "s_ex", "s_half", "s_neg", "s_pos", "s_ace"]
    .reduce((a, k) => a + (Number(raw[k]) || 0), 0);
  const hitPctEff = s.hitPct ?? (s.attempts ? (s.kills - s.attackErrors) / s.attempts : null);

  const groups: { title: string; accent: string; rows: [string, string, boolean?][] }[] = [
    { title: "Attack", accent: "var(--volt)", rows: [
      ["Kills", num(s.kills)], ["Hitting %", pct(hitPctEff), true], ["Errors", num(s.attackErrors)],
      ["Blocked", num(Number(raw.a_blocked) || 0)], ["Attempts", num(s.attempts)],
    ]},
    { title: "Serve", accent: "var(--azure)", rows: [
      ["Aces", num(s.aces)], ["Errors", num(s.serveErrors)], ["Total serves", num(serveTotal)],
    ]},
    { title: "Reception", accent: "var(--mint, #22E1B4)", rows: [
      ["Total", num(s.receptions)], ["Positive %", pct(pctFromRaw(raw.r_pos_pct)), true],
      ["Excellent %", pct(s.receptionExc), true],
    ]},
    { title: "Block & Dig", accent: "var(--amber)", rows: [
      ["Block points", num(s.blocks)], ["Digs", s.digs == null ? "—" : num(s.digs)],
    ]},
  ];

  const header: [string, string][] = [
    ["Matches", String(s.matches || "—")], ["Sets", String(s.sets || "—")],
    ["Points", num(s.points)], ["Points/set", sets ? (s.points / sets).toFixed(2) : "—"],
  ];

  return (
    <section className="card-elevated rounded-3xl p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Season stats</h2>
        <div className="inline-flex rounded-full bg-surface2 p-0.5 text-sm">
          <button onClick={() => setPerSet(false)}
            className={`rounded-full px-3 py-1 ${!perSet ? "bg-volt text-black font-semibold" : "text-muted"}`}>Total</button>
          <button onClick={() => setPerSet(true)}
            className={`rounded-full px-3 py-1 ${perSet ? "bg-volt text-black font-semibold" : "text-muted"}`}>Per set</button>
        </div>
      </div>

      {leagues.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {leagues.map((l) => (
            <button key={l.slug} onClick={() => pickLeague(l.slug)}
              className={`rounded-full px-3 py-1 text-sm ${l.slug === leagueKey ? "bg-azure text-black font-semibold" : "chip hover:text-azure"}`}>
              {l.name}
            </button>
          ))}
        </div>
      )}

      {filtered.length > 1 && (
        <div className="mb-5 flex flex-wrap gap-1.5">
          {filtered.map((ss, idx) => (
            <button key={LKEY(ss) + "-" + ss.season} onClick={() => setI(idx)}
              className={`rounded-full px-3 py-1 text-sm ${idx === safeI ? "bg-fg text-bg font-semibold" : "chip hover:text-volt"}`}>
              {ss.season}
            </button>
          ))}
        </div>
      )}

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
        {groups.map((g) => (
          <div key={g.title} className="rounded-2xl border border-border/60 p-4">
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
        {leagueKey.startsWith("cev-")
          ? "Source: CEV European Cups. This feed has no attack-attempt data, so hitting % is unavailable; rating is cev-v1 (per-set scoring + reception)."
          : "Source: DataProject league stats. Digs aren’t collected in this feed (shown as “—”)."}
        {perSet ? " Per-set = total ÷ sets played." : ""}
      </p>
    </section>
  );
}
