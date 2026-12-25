"use client";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend,
} from "recharts";
import { X, Search, Lock } from "lucide-react";
import { RatingBadge } from "@/components/ui/RatingBadge";
import { PositionChip } from "@/components/ui/PositionChip";
import { Flag } from "@/components/ui/Flag";
import { ClubCrest } from "@/components/ui/ClubCrest";
import type { Position } from "@/lib/data/types";

const SERIES = ["var(--volt)", "var(--azure)", "var(--amber)", "139 123 255", "var(--danger)"];
const FREE_MAX = 2;

export type CompareSeason = {
  season: string; matches: number; sets: number; kills: number; attackErrors: number; attempts: number;
  blocks: number; digs: number; aces: number; receptions: number; points: number; rating: number | null;
};
export type CompareItem = {
  slug: string; name: string; position: Position; nationality: string | null;
  club: string; country: string; league: string; logoUrl: string | null; rating: number | null; percentile: number | null;
  age?: number | null; heightCm?: number | null; weightKg?: number | null;
  spikeReachCm?: number | null; blockReachCm?: number | null; dominantHand?: string | null; birthplace?: string | null;
  radar: { metric: string; value: number }[]; seasons: CompareSeason[];
};

export function CompareView({ items, canUsePaid }: { items: CompareItem[]; canUsePaid: boolean }) {
  const t = useTranslations("compare");
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState<Record<string, string>>({});
  const [perSet, setPerSet] = useState(false);

  const slugs = items.map((i) => i.slug);
  const maxSlots = canUsePaid ? 5 : FREE_MAX;
  const setPlayers = (next: string[]) => router.push(`/compare${next.length ? `?players=${next.join(",")}` : ""}`);
  const remove = (slug: string) => setPlayers(slugs.filter((s) => s !== slug));
  const add = (slug: string) => { setQ(""); setHits([]); if (!slugs.includes(slug)) setPlayers([...slugs, slug]); };

  async function search(value: string) {
    setQ(value);
    if (value.trim().length < 2) { setHits([]); return; }
    setBusy(true);
    try {
      const r = await fetch(`/api/search?q=${encodeURIComponent(value)}`);
      const d = await r.json();
      setHits(d.results.filter((x: any) => !slugs.includes(x.slug)));
    } finally { setBusy(false); }
  }

  const seasonsOf = (it: CompareItem) => [...it.seasons].sort((a, b) => b.season.localeCompare(a.season));
  const seasonOf = (it: CompareItem): CompareSeason => {
    const list = seasonsOf(it);
    return list.find((s) => s.season === sel[it.slug]) ?? list[0];
  };

  // Radar overlay (live skill profile)
  const metrics = items.find((i) => i.radar.length)?.radar.map((m) => m.metric) ?? [];
  const radarData = metrics.map((metric) => {
    const row: Record<string, any> = { metric };
    items.forEach((it) => (row[it.name] = it.radar.find((r) => r.metric === metric)?.value ?? 0));
    return row;
  });

  type Row = { label: string; kind: "rating" | "pct" | "count"; get: (s: CompareSeason) => number | null };
  const rows: Row[] = [
    { label: t("rating"), kind: "rating", get: (s) => s.rating },
    { label: t("hitting"), kind: "pct", get: (s) => (s.attempts > 0 ? ((s.kills - s.attackErrors) / s.attempts) * 100 : null) },
    { label: t("kills"), kind: "count", get: (s) => s.kills },
    { label: t("blocks"), kind: "count", get: (s) => s.blocks },
    { label: t("digs"), kind: "count", get: (s) => s.digs },
    { label: t("aces"), kind: "count", get: (s) => s.aces },
    { label: t("receptions"), kind: "count", get: (s) => s.receptions },
  ];
  const cellValue = (row: Row, s: CompareSeason): number | null => {
    const raw = row.get(s);
    if (raw == null) return null;
    if (row.kind === "count" && perSet) return s.sets > 0 ? raw / s.sets : null;
    return raw;
  };
  const fmt = (row: Row, v: number | null): string => {
    if (v == null) return "—";
    if (row.kind === "rating") return String(Math.round(v));
    if (row.kind === "pct") return `${v.toFixed(1)}%`;
    return perSet ? v.toFixed(2) : String(Math.round(v));
  };

  const infoRows: { label: string; get: (it: CompareItem) => string | null; num?: (it: CompareItem) => number | null; best?: "max" | "min" }[] = [
    { label: "Position", get: (it) => it.position },
    { label: "Age", get: (it) => (it.age != null ? `${it.age}` : null), num: (it) => it.age ?? null, best: "min" },
    { label: "Height", get: (it) => (it.heightCm ? `${it.heightCm} cm` : null), num: (it) => it.heightCm ?? null, best: "max" },
    { label: "Weight", get: (it) => (it.weightKg ? `${it.weightKg} kg` : null) },
    { label: "Spike reach", get: (it) => (it.spikeReachCm ? `${it.spikeReachCm} cm` : null), num: (it) => it.spikeReachCm ?? null, best: "max" },
    { label: "Block reach", get: (it) => (it.blockReachCm ? `${it.blockReachCm} cm` : null), num: (it) => it.blockReachCm ?? null, best: "max" },
    { label: "Hand", get: (it) => (it.dominantHand ? it.dominantHand[0].toUpperCase() + it.dominantHand.slice(1).toLowerCase() : null) },
    { label: "Nationality", get: (it) => it.nationality },
    { label: "Club", get: (it) => it.club },
    { label: "League", get: (it) => it.league },
  ];
  const hasInfo = infoRows.some((r) => items.some((it) => r.get(it) != null));

  const canAdd = items.length < maxSlots;
  const lockedSlot = !canUsePaid && items.length >= FREE_MAX;
  const selectCls = "mt-3 h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold focus:border-volt";

  return (
    <div className="space-y-8">
      {/* selected + add */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it, idx) => {
          const list = seasonsOf(it);
          return (
            <div key={it.slug} className="card-elevated relative rounded-2xl p-4">
              <button onClick={() => remove(it.slug)} className="absolute right-3 top-3 text-muted hover:text-danger" aria-label="Remove"><X className="h-4 w-4" /></button>
              <div className="flex items-center gap-3">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: `rgb(${SERIES[idx % SERIES.length]})` }} />
                <RatingBadge rating={it.rating} size={44} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {it.nationality && <Flag country={it.nationality} size={15} />}
                    <span className="truncate font-display font-semibold">{it.name}</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted">
                    <PositionChip position={it.position} /> <ClubCrest name={it.club} logoUrl={it.logoUrl} size={15} /> <span className="truncate">{it.club}</span>
                  </div>
                </div>
              </div>
              {list.length > 1 && (
                <select value={sel[it.slug] ?? list[0].season} onChange={(e) => setSel((m) => ({ ...m, [it.slug]: e.target.value }))} className={selectCls} aria-label={`Season for ${it.name}`}>
                  {list.map((s) => <option key={s.season} value={s.season}>{s.season} · {s.sets} sets</option>)}
                </select>
              )}
            </div>
          );
        })}

        {canAdd && (
          <div className="card-elevated relative rounded-2xl p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input value={q} onChange={(e) => search(e.target.value)} placeholder={t("addPlaceholder")} className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-volt" />
            </div>
            {(hits.length > 0 || busy) && (
              <div className="absolute left-4 right-4 top-16 z-20 overflow-hidden rounded-xl border border-line bg-surface shadow-xl">
                {busy && <div className="px-3 py-2 text-sm text-muted">…</div>}
                {hits.map((h) => (
                  <button key={h.slug} onClick={() => add(h.slug)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-surface2">
                    <Flag country={h.country} size={15} /> <span className="flex-1 truncate">{h.name}</span><span className="text-xs text-muted">{h.club}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {lockedSlot && (
          <div className="card-elevated flex flex-col items-center justify-center gap-2 rounded-2xl border-dashed p-4 text-center">
            <Lock className="h-5 w-5 text-amber" /><p className="text-sm text-muted">{t("upgradeHint")}</p>
            <a href="/pricing" className="btn btn-primary h-8 px-3 text-xs">{t("upgradeCta")}</a>
          </div>
        )}
      </div>

      {items.length < 2 ? (
        <p className="card-elevated rounded-2xl px-6 py-12 text-center text-muted">{t("needTwo")}</p>
      ) : (
        <>
          {/* overlaid radar */}
          <div className="card-elevated rounded-3xl p-6">
            <h2 className="mb-2 font-display text-lg font-bold">{t("radarTitle")}</h2>
            {radarData.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted">Skill profile isn&apos;t available for these players yet.</p>
            ) : (
              <div className="h-[360px] w-full">
                <ResponsiveContainer>
                  <RadarChart data={radarData} outerRadius="70%">
                    <PolarGrid stroke="rgb(var(--line))" />
                    <PolarAngleAxis dataKey="metric" tick={{ fill: "rgb(var(--muted))", fontSize: 12, fontWeight: 600 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                    {items.map((it, idx) => (
                      <Radar key={it.slug} name={it.name} dataKey={it.name} stroke={`rgb(${SERIES[idx % SERIES.length]})`} fill={`rgb(${SERIES[idx % SERIES.length]})`} fillOpacity={0.14} strokeWidth={2} />
                    ))}
                    <Legend wrapperStyle={{ fontSize: 13 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* player info side by side */}
          {hasInfo && (
            <div className="card-elevated rounded-3xl p-2 sm:p-4">
              <h2 className="px-2 pb-3 pt-1 font-display text-lg font-bold">Player info</h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[480px] text-sm">
                  <thead>
                    <tr className="text-left text-muted">
                      <th className="px-4 py-3 font-medium">Attribute</th>
                      {items.map((it, idx) => (
                        <th key={it.slug} className="px-4 py-3 text-right font-semibold" style={{ color: `rgb(${SERIES[idx % SERIES.length]})` }}>{it.name.split(" ").slice(-1)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {infoRows.map((row) => {
                      const nums = row.num ? items.map(row.num) : [];
                      const valid = nums.filter((v): v is number => v != null);
                      const best = row.best && valid.length ? (row.best === "max" ? Math.max(...valid) : Math.min(...valid)) : null;
                      return (
                        <tr key={row.label} className="border-t border-line">
                          <td className="px-4 py-3 text-muted">{row.label}</td>
                          {items.map((it) => {
                            const txt = row.get(it);
                            const isBest = best != null && row.num != null && row.num(it) === best && valid.length > 1;
                            return <td key={it.slug} className={`px-4 py-3 text-right ${isBest ? "font-bold text-volt" : txt ? "" : "text-muted/50"}`}>{txt ?? "—"}</td>;
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* stat table with total / per-set toggle */}
          <div className="card-elevated rounded-3xl p-2 sm:p-4">
            <div className="flex items-center justify-between px-2 pb-3 pt-1">
              <h2 className="font-display text-lg font-bold">Season stats</h2>
              <div className="inline-flex rounded-lg border border-line bg-surface2 p-0.5 text-xs font-semibold">
                <button onClick={() => setPerSet(false)} aria-pressed={!perSet} className={`rounded-md px-3 py-1.5 ${!perSet ? "bg-volt text-[#06130B]" : "text-muted"}`}>Total</button>
                <button onClick={() => setPerSet(true)} aria-pressed={perSet} className={`rounded-md px-3 py-1.5 ${perSet ? "bg-volt text-[#06130B]" : "text-muted"}`}>Per set</button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="px-4 py-3 font-medium">{t("metric")}</th>
                    {items.map((it, idx) => (
                      <th key={it.slug} className="px-4 py-3 text-right font-semibold" style={{ color: `rgb(${SERIES[idx % SERIES.length]})` }}>
                        {it.name.split(" ").slice(-1)}<span className="block text-[0.7rem] font-normal text-muted">{seasonOf(it).season}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const vals = items.map((it) => cellValue(row, seasonOf(it)));
                    const nums = vals.filter((v): v is number => v != null);
                    const top = nums.length ? Math.max(...nums) : null;
                    return (
                      <tr key={row.label} className="border-t border-line">
                        <td className="px-4 py-3 text-muted">{row.label}</td>
                        {items.map((it, i) => (
                          <td key={it.slug} className={`px-4 py-3 text-right tabular-nums ${vals[i] != null && vals[i] === top ? "font-bold text-volt" : ""}`}>{fmt(row, vals[i])}</td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
