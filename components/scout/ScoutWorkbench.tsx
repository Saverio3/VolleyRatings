"use client";
import { useState, useTransition, useMemo } from "react";
import { useRouter, usePathname } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";
import { Search, Sparkles, SlidersHorizontal, Table2, ScatterChart, X, Scale, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { POSITIONS, positionMeta } from "@/lib/ui/scales";
import { Flag } from "@/components/ui/Flag";
import { ClubCrest } from "@/components/ui/ClubCrest";
import { SaveButton } from "@/components/workspace/SaveButton";
import type { ScoutPlayer } from "@/lib/data";
import type { League } from "@/lib/data/types";

const COUNTRY_NAMES: Record<string, string> = {
  GR: "Greece", TR: "Turkey", RS: "Serbia", BG: "Bulgaria", ES: "Spain", CZ: "Czechia", HR: "Croatia",
  PT: "Portugal", FI: "Finland", HU: "Hungary", SK: "Slovakia", RO: "Romania", SE: "Sweden", CH: "Switzerland",
  BR: "Brazil", NO: "Norway", LV: "Latvia", LT: "Lithuania", IS: "Iceland", IL: "Israel", BA: "Bosnia",
  UA: "Ukraine", DE: "Germany", BE: "Belgium", SI: "Slovenia", IT: "Italy", FR: "France", US: "USA", JP: "Japan", PL: "Poland", NL: "Netherlands",
};
function tc(s: string) { return s.replace(/\b([A-ZÀ-Þ][A-ZÀ-Þ'’-]{1,})\b/g, (w) => w[0] + w.slice(1).toLowerCase()); }

type Draft = {
  q: string; gender: string; country: string; league: string; positions: string[];
  ratingMin: string; ratingMax: string; ageMin: string; ageMax: string;
  heightMin: string; heightMax: string; outlookMin: string;
  killsPerSetMin: string; blocksPerSetMin: string; acesPerSetMin: string; digsPerSetMin: string; hitPctMin: string; sort: string;
};
const EMPTY: Draft = { q: "", gender: "", country: "", league: "", positions: [], ratingMin: "", ratingMax: "", ageMin: "", ageMax: "", heightMin: "", heightMax: "", outlookMin: "", killsPerSetMin: "", blocksPerSetMin: "", acesPerSetMin: "", digsPerSetMin: "", hitPctMin: "", sort: "rating" };

const PRESETS: { label: string; patch: Partial<Draft> }[] = [
  { label: "Young & high-potential", patch: { ...EMPTY, ageMax: "23", ratingMin: "72", sort: "potential" } },
  { label: "Elite finishers", patch: { ...EMPTY, positions: ["OH", "OPP"], ratingMin: "85", hitPctMin: "0.45", sort: "rating" } },
  { label: "Big blockers", patch: { ...EMPTY, positions: ["MB"], blocksPerSetMin: "0.7", sort: "blocks" } },
  { label: "Defensive liberos", patch: { ...EMPTY, positions: ["L"], sort: "digs" } },
];

export function ScoutWorkbench({
  initial, leagues, results, total, page, pageSize, scatter, savedSlugs,
}: {
  initial: Draft; leagues: League[]; results: ScoutPlayer[]; total: number; page: number; pageSize: number;
  scatter: { slug: string; name: string; position: string; age: number | null; heightCm: number | null; rating: number | null; proOutlook: number | null }[];
  savedSlugs: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [draft, setDraft] = useState<Draft>(initial);
  const [view, setView] = useState<"table" | "map">("table");
  const [xAxis, setXAxis] = useState<"age" | "heightCm">("age");
  const [sel, setSel] = useState<string[]>([]);
  const [smart, setSmart] = useState("");
  const [smartBusy, setSmartBusy] = useState(false);
  const saved = new Set(savedSlugs);

  const commit = (d: Draft, resetPage = true) => {
    const p = new URLSearchParams();
    if (d.q) p.set("q", d.q);
    if (d.gender) p.set("gender", d.gender);
    if (d.country) p.set("country", d.country);
    if (d.league) p.set("league", d.league);
    if (d.positions.length) p.set("positions", d.positions.join(","));
    for (const k of ["ratingMin", "ratingMax", "ageMin", "ageMax", "heightMin", "heightMax", "outlookMin", "killsPerSetMin", "blocksPerSetMin", "acesPerSetMin", "digsPerSetMin", "hitPctMin"] as const) {
      if (d[k]) p.set(k, d[k]);
    }
    if (d.sort && d.sort !== "rating") p.set("sort", d.sort);
    if (!resetPage && page > 1) p.set("page", String(page));
    start(() => router.push(`${pathname}?${p.toString()}`));
  };
  const apply = () => commit(draft);
  const reset = () => { setDraft(EMPTY); start(() => router.push(pathname)); };
  const setSort = (s: string) => { const d = { ...draft, sort: s }; setDraft(d); commit(d); };
  const goPage = (n: number) => { const p = new URLSearchParams(window.location.search); p.set("page", String(n)); start(() => router.push(`${pathname}?${p.toString()}`)); };
  const togglePos = (pos: string) => setDraft((d) => ({ ...d, positions: d.positions.includes(pos) ? d.positions.filter((x) => x !== pos) : [...d.positions, pos] }));

  async function runSmart() {
    if (!smart.trim()) return;
    setSmartBusy(true);
    try {
      const r = await fetch("/api/smart-search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: smart }) });
      if (r.ok) {
        const { filters } = await r.json();
        const d: Draft = { ...EMPTY };
        if (filters.position) d.positions = [filters.position];
        if (filters.league) d.league = filters.league;
        if (filters.minRating) d.ratingMin = String(filters.minRating);
        if (filters.q) d.q = filters.q;
        setDraft(d); commit(d);
      } else if (r.status === 403) {
        alert("AI search is a Player Pro feature.");
      }
    } finally { setSmartBusy(false); }
  }

  const countries = useMemo(() => [...new Set(leagues.map((l) => l.country).filter(Boolean))].sort((a, b) => (COUNTRY_NAMES[a] ?? a).localeCompare(COUNTRY_NAMES[b] ?? b)), [leagues]);
  const leagueOpts = leagues.filter((l) => (!draft.country || l.country === draft.country) && (!draft.gender || l.gender === draft.gender));
  const chips = activeChips(draft, leagues);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className={pending ? "opacity-70 transition-opacity" : "transition-opacity"}>
      {/* Smart search bar */}
      <div className="card-elevated ring-gradient relative overflow-hidden rounded-2xl p-4">
        <div className="pointer-events-none absolute right-0 top-0 h-28 w-28 rounded-full bg-volt/10 blur-3xl" />
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 shrink-0 text-volt" />
          <input value={smart} onChange={(e) => setSmart(e.target.value)} onKeyDown={(e) => e.key === "Enter" && runSmart()}
            placeholder="Describe the player — e.g. “young fast opposite in Italy, elite rating”"
            className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted" />
          <button onClick={runSmart} disabled={smartBusy} className="btn btn-primary h-10 shrink-0 px-4 text-sm">
            {smartBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Smart search
          </button>
        </div>
        <p className="mt-2 pl-7 text-xs text-muted">AI reads your description and fills the filters below — then fine-tune them.</p>
      </div>

      {/* presets */}
      <div className="mt-4 flex flex-wrap gap-2">
        {PRESETS.map((pr) => (
          <button key={pr.label} onClick={() => { const d = { ...EMPTY, ...pr.patch } as Draft; setDraft(d); commit(d); }}
            className="chip hover:text-volt">{pr.label}</button>
        ))}
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[280px_1fr]">
        {/* ── Filter panel ── */}
        <aside className="card-elevated h-max rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2"><SlidersHorizontal className="h-4 w-4 text-volt" /><h2 className="font-display text-sm font-bold uppercase tracking-wide">Filters</h2></div>

          <Field label="Search name / club">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} onKeyDown={(e) => e.key === "Enter" && apply()}
                className="h-9 w-full rounded-lg border border-line bg-surface pl-8 pr-2 text-sm focus:border-volt" placeholder="Any" />
            </div>
          </Field>

          <Field label="Position">
            <div className="flex flex-wrap gap-1.5">
              {POSITIONS.filter((p) => p !== "DS").map((p) => (
                <button key={p} onClick={() => togglePos(p)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${draft.positions.includes(p) ? "bg-volt text-black" : "chip hover:text-volt"}`}>{p}</button>
              ))}
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Gender"><Select value={draft.gender} onChange={(v) => setDraft({ ...draft, gender: v, league: "" })} opts={[["", "All"], ["women", "Women"], ["men", "Men"]]} /></Field>
            <Field label="Country"><Select value={draft.country} onChange={(v) => setDraft({ ...draft, country: v, league: "" })} opts={[["", "All"], ...countries.map((c) => [c, COUNTRY_NAMES[c] ?? c] as [string, string])]} /></Field>
          </div>
          <Field label="League"><Select value={draft.league} onChange={(v) => setDraft({ ...draft, league: v })} opts={[["", "All leagues"], ...leagueOpts.map((l) => [l.slug, l.name] as [string, string])]} /></Field>

          <Range label="VR rating" a={draft.ratingMin} b={draft.ratingMax} min={20} max={99} onA={(v) => setDraft({ ...draft, ratingMin: v })} onB={(v) => setDraft({ ...draft, ratingMax: v })} />
          <Range label="Age" a={draft.ageMin} b={draft.ageMax} min={15} max={45} onA={(v) => setDraft({ ...draft, ageMin: v })} onB={(v) => setDraft({ ...draft, ageMax: v })} note="only players with a known birthdate" />
          <Range label="Height (cm)" a={draft.heightMin} b={draft.heightMax} min={150} max={220} onA={(v) => setDraft({ ...draft, heightMin: v })} onB={(v) => setDraft({ ...draft, heightMax: v })} />

          <Field label="Min pro-outlook (potential)"><Num value={draft.outlookMin} onChange={(v) => setDraft({ ...draft, outlookMin: v })} placeholder="0–100" /></Field>

          <details className="mt-1 border-t border-line pt-3">
            <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-muted">Per-set skill minimums</summary>
            <div className="mt-3 space-y-3">
              <Field label="Kills / set ≥" tight><Num value={draft.killsPerSetMin} onChange={(v) => setDraft({ ...draft, killsPerSetMin: v })} placeholder="e.g. 3.0" step="0.1" /></Field>
              <Field label="Blocks / set ≥" tight><Num value={draft.blocksPerSetMin} onChange={(v) => setDraft({ ...draft, blocksPerSetMin: v })} placeholder="e.g. 0.7" step="0.1" /></Field>
              <Field label="Aces / set ≥" tight><Num value={draft.acesPerSetMin} onChange={(v) => setDraft({ ...draft, acesPerSetMin: v })} placeholder="e.g. 0.3" step="0.1" /></Field>
              <Field label="Digs / set ≥" tight><Num value={draft.digsPerSetMin} onChange={(v) => setDraft({ ...draft, digsPerSetMin: v })} placeholder="e.g. 2.0" step="0.1" /></Field>
              <Field label="Hitting % ≥" tight><Num value={draft.hitPctMin} onChange={(v) => setDraft({ ...draft, hitPctMin: v })} placeholder="e.g. 0.45" step="0.01" /></Field>
            </div>
          </details>

          <div className="mt-4 flex gap-2">
            <button onClick={apply} className="btn btn-primary h-10 flex-1 text-sm">Show results</button>
            <button onClick={reset} className="btn btn-ghost h-10 px-3 text-sm">Reset</button>
          </div>
        </aside>

        {/* ── Results ── */}
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-display text-lg font-bold">{total.toLocaleString()}</span>
              <span className="text-muted">players match</span>
            </div>
            <div className="flex items-center gap-3">
              <Select value={draft.sort} onChange={setSort} opts={[["rating", "Sort: Rating"], ["potential", "Sort: Potential"], ["age", "Sort: Youngest"], ["height", "Sort: Tallest"], ["kills", "Sort: Kills/set"], ["blocks", "Sort: Blocks/set"], ["aces", "Sort: Aces/set"], ["digs", "Sort: Digs/set"]]} />
              <div className="inline-flex rounded-lg bg-surface2 p-0.5">
                <button onClick={() => setView("table")} className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold ${view === "table" ? "bg-volt text-black" : "text-muted"}`}><Table2 className="h-3.5 w-3.5" /> Table</button>
                <button onClick={() => setView("map")} className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold ${view === "map" ? "bg-volt text-black" : "text-muted"}`}><ScatterChart className="h-3.5 w-3.5" /> Map</button>
              </div>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {chips.map((c) => <span key={c.key} className="inline-flex items-center gap-1 rounded-full bg-surface2 px-2.5 py-1 text-xs text-muted"><span className="text-fg">{c.label}</span><button onClick={() => { const d = { ...draft, ...c.clear }; setDraft(d); commit(d); }}><X className="h-3 w-3 hover:text-volt" /></button></span>)}
            </div>
          )}

          {view === "table" ? (
            <ResultsTable results={results} saved={saved} sel={sel} setSel={setSel} />
          ) : (
            <ScatterMap data={scatter} xAxis={xAxis} setXAxis={setXAxis} />
          )}

          {view === "table" && totalPages > 1 && (
            <div className="mt-4 flex items-center justify-center gap-3 text-sm">
              <button disabled={page <= 1} onClick={() => goPage(page - 1)} className="btn btn-ghost h-9 px-3 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /> Prev</button>
              <span className="text-muted">Page {page} / {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => goPage(page + 1)} className="btn btn-ghost h-9 px-3 disabled:opacity-40">Next <ChevronRight className="h-4 w-4" /></button>
            </div>
          )}
        </div>
      </div>

      {/* compare bar */}
      {sel.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-30 mx-auto flex w-max items-center gap-3 rounded-full border border-line bg-surface/95 px-4 py-2 shadow-2xl backdrop-blur">
          <span className="text-sm text-muted"><span className="font-semibold text-fg">{sel.length}</span> selected</span>
          <Link href={`/compare?players=${sel.slice(0, 5).join(",")}`} className="btn btn-primary h-9 px-4 text-sm"><Scale className="h-4 w-4" /> Compare</Link>
          <button onClick={() => setSel([])} className="text-sm text-muted hover:text-volt">Clear</button>
        </div>
      )}
    </div>
  );
}

function ResultsTable({ results, saved, sel, setSel }: { results: ScoutPlayer[]; saved: Set<string>; sel: string[]; setSel: (s: string[]) => void }) {
  if (!results.length) return <div className="card-elevated rounded-2xl p-10 text-center text-muted">No players match these filters. Try widening the range.</div>;
  const toggle = (slug: string) => setSel(sel.includes(slug) ? sel.filter((s) => s !== slug) : sel.length < 5 ? [...sel, slug] : sel);
  return (
    <div className="card-elevated overflow-hidden rounded-2xl">
      <div className="hidden grid-cols-[1.6rem_1fr_3rem_3rem_3.5rem_3.5rem_3.5rem_3.5rem_2rem] gap-2 border-b border-line px-4 py-2.5 text-[0.7rem] font-semibold uppercase tracking-wide text-muted sm:grid">
        <span /><span>Player</span><span className="text-center">Pos</span><span className="text-right">Age</span><span className="text-right">Ht</span><span className="text-right">K/s</span><span className="text-right">B/s</span><span className="text-right">VR</span><span />
      </div>
      {results.map((p) => {
        const on = sel.includes(p.slug);
        return (
          <div key={p.slug} className={`grid grid-cols-[1.6rem_1fr_auto] items-center gap-2 border-b border-line px-4 py-2.5 last:border-0 sm:grid-cols-[1.6rem_1fr_3rem_3rem_3.5rem_3.5rem_3.5rem_3.5rem_2rem] ${on ? "bg-volt/5" : "hover:bg-surface2/50"}`}>
            <input type="checkbox" checked={on} onChange={() => toggle(p.slug)} className="h-4 w-4 accent-volt" />
            <Link href={`/players/${p.slug}`} className="flex min-w-0 items-center gap-2">
              {p.nationality && <Flag country={p.nationality} size={18} />}
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-fg">{tc(p.name)}</span>
                <span className="flex items-center gap-1 truncate text-xs text-muted"><ClubCrest name={p.club.name} logoUrl={p.club.logoUrl} /> {p.club.name}</span>
              </span>
            </Link>
            <span className="hidden text-center sm:block"><span className="rounded px-1.5 py-0.5 text-[0.7rem] font-bold" style={{ background: `rgb(${positionMeta[p.position as keyof typeof positionMeta]?.color ?? "var(--muted)"} / 0.15)`, color: `rgb(${positionMeta[p.position as keyof typeof positionMeta]?.color ?? "var(--muted)"})` }}>{p.position}</span></span>
            <span className="hidden text-right text-sm tabular-nums text-muted sm:block">{p.age ?? "—"}</span>
            <span className="hidden text-right text-sm tabular-nums text-muted sm:block">{p.heightCm ?? "—"}</span>
            <span className="hidden text-right text-sm tabular-nums text-muted sm:block">{p.killsPerSet != null ? p.killsPerSet.toFixed(1) : "—"}</span>
            <span className="hidden text-right text-sm tabular-nums text-muted sm:block">{p.blocksPerSet != null ? p.blocksPerSet.toFixed(1) : "—"}</span>
            <span className={`text-right font-display text-lg font-extrabold ${p.rating != null && p.rating >= 90 ? "text-amber" : p.rating != null && p.rating >= 80 ? "text-volt" : "text-azure"}`}>{p.rating != null ? Math.round(p.rating) : "—"}</span>
            <span className="hidden justify-self-end sm:block"><SaveButton slug={p.slug} initialSaved={saved.has(p.slug)} /></span>
          </div>
        );
      })}
    </div>
  );
}

function ScatterMap({ data, xAxis, setXAxis }: { data: { slug: string; name: string; position: string; age: number | null; heightCm: number | null; rating: number | null }[]; xAxis: "age" | "heightCm"; setXAxis: (x: "age" | "heightCm") => void }) {
  const pts = data.filter((d) => d.rating != null && d[xAxis] != null) as { slug: string; name: string; position: string; age: number; heightCm: number; rating: number }[];
  const W = 760, H = 440, pad = 44;
  const xs = pts.map((p) => p[xAxis] as number);
  const xmin = Math.min(...xs, xAxis === "age" ? 16 : 160), xmax = Math.max(...xs, xAxis === "age" ? 40 : 210);
  const ymin = Math.min(...pts.map((p) => p.rating), 40), ymax = 100;
  const X = (v: number) => pad + ((v - xmin) / (xmax - xmin || 1)) * (W - 2 * pad);
  const Y = (v: number) => H - pad - ((v - ymin) / (ymax - ymin || 1)) * (H - 2 * pad);
  const xLabel = xAxis === "age" ? "Age" : "Height (cm)";
  return (
    <div className="card-elevated rounded-2xl p-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm text-muted"><span className="font-semibold text-fg">{pts.length}</span> players plotted · dot colour = position</p>
        <div className="inline-flex rounded-lg bg-surface2 p-0.5 text-xs">
          <button onClick={() => setXAxis("age")} className={`rounded-md px-2.5 py-1 font-semibold ${xAxis === "age" ? "bg-volt text-black" : "text-muted"}`}>Age</button>
          <button onClick={() => setXAxis("heightCm")} className={`rounded-md px-2.5 py-1 font-semibold ${xAxis === "heightCm" ? "bg-volt text-black" : "text-muted"}`}>Height</button>
        </div>
      </div>
      {pts.length < 3 ? (
        <div className="grid h-72 place-items-center text-sm text-muted">Not enough players with a known {xLabel.toLowerCase()} for this filter.</div>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
          {[50, 60, 70, 80, 90, 100].map((g) => (<g key={g}><line x1={pad} y1={Y(g)} x2={W - pad} y2={Y(g)} stroke="rgb(var(--line))" strokeWidth="1" /><text x={pad - 8} y={Y(g) + 3} textAnchor="end" className="fill-[rgb(var(--muted))] text-[10px]">{g}</text></g>))}
          <text x={14} y={H / 2} transform={`rotate(-90 14 ${H / 2})`} textAnchor="middle" className="fill-[rgb(var(--muted))] text-[11px] font-semibold">VR rating</text>
          <text x={W / 2} y={H - 10} textAnchor="middle" className="fill-[rgb(var(--muted))] text-[11px] font-semibold">{xLabel}</text>
          {pts.map((p) => (
            <Link key={p.slug} href={`/players/${p.slug}`}>
              <circle cx={X(p[xAxis])} cy={Y(p.rating)} r="4" fill={`rgb(${positionMeta[p.position as keyof typeof positionMeta]?.color ?? "var(--muted)"})`} fillOpacity="0.72" className="cursor-pointer transition-all hover:r-6">
                <title>{tc(p.name)} · {p.position} · VR {Math.round(p.rating)} · {xLabel} {p[xAxis]}</title>
              </circle>
            </Link>
          ))}
        </svg>
      )}
      <div className="mt-2 flex flex-wrap gap-3">
        {(["OH", "OPP", "MB", "S", "L"] as const).map((p) => (
          <span key={p} className="flex items-center gap-1.5 text-xs text-muted"><span className="h-2.5 w-2.5 rounded-full" style={{ background: `rgb(${positionMeta[p].color})` }} /> {positionMeta[p].full}</span>
        ))}
      </div>
    </div>
  );
}

/* ── small controls ── */
function Field({ label, children, tight }: { label: string; children: React.ReactNode; tight?: boolean }) {
  return <div className={tight ? "flex items-center justify-between gap-2" : "mb-3"}><label className={`block text-xs font-semibold text-muted ${tight ? "" : "mb-1.5"}`}>{label}</label>{children}</div>;
}
function Select({ value, onChange, opts }: { value: string; onChange: (v: string) => void; opts: [string, string][] }) {
  return <select value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-full rounded-lg border border-line bg-surface px-2 text-sm font-medium focus:border-volt">{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
}
function Num({ value, onChange, placeholder, step, hide }: { value: string; onChange: (v: string) => void; placeholder?: string; step?: string; hide?: boolean }) {
  if (hide) return null;
  return <input type="number" inputMode="decimal" step={step} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-9 w-24 rounded-lg border border-line bg-surface px-2 text-sm focus:border-volt" />;
}
function Range({ label, a, b, min, max, onA, onB, note }: { label: string; a: string; b: string; min: number; max: number; onA: (v: string) => void; onB: (v: string) => void; note?: string }) {
  return (
    <div className="mb-3">
      <label className="mb-1.5 block text-xs font-semibold text-muted">{label}</label>
      <div className="flex items-center gap-2">
        <input type="number" value={a} onChange={(e) => onA(e.target.value)} placeholder={`${min}`} className="h-9 w-full rounded-lg border border-line bg-surface px-2 text-sm focus:border-volt" />
        <span className="text-muted">–</span>
        <input type="number" value={b} onChange={(e) => onB(e.target.value)} placeholder={`${max}`} className="h-9 w-full rounded-lg border border-line bg-surface px-2 text-sm focus:border-volt" />
      </div>
      {note && <p className="mt-1 text-[0.7rem] text-muted">{note}</p>}
    </div>
  );
}

function activeChips(d: Draft, leagues: League[]): { key: string; label: string; clear: Partial<Draft> }[] {
  const out: { key: string; label: string; clear: Partial<Draft> }[] = [];
  if (d.positions.length) out.push({ key: "pos", label: d.positions.join("/"), clear: { positions: [] } });
  if (d.gender) out.push({ key: "gender", label: d.gender === "men" ? "Men" : "Women", clear: { gender: "" } });
  if (d.league) out.push({ key: "league", label: leagues.find((l) => l.slug === d.league)?.name ?? d.league, clear: { league: "" } });
  else if (d.country) out.push({ key: "country", label: COUNTRY_NAMES[d.country] ?? d.country, clear: { country: "" } });
  if (d.ratingMin || d.ratingMax) out.push({ key: "vr", label: `VR ${d.ratingMin || "20"}–${d.ratingMax || "99"}`, clear: { ratingMin: "", ratingMax: "" } });
  if (d.ageMin || d.ageMax) out.push({ key: "age", label: `Age ${d.ageMin || "15"}–${d.ageMax || "45"}`, clear: { ageMin: "", ageMax: "" } });
  if (d.heightMin || d.heightMax) out.push({ key: "ht", label: `${d.heightMin || "150"}–${d.heightMax || "220"}cm`, clear: { heightMin: "", heightMax: "" } });
  if (d.outlookMin) out.push({ key: "out", label: `Potential ≥${d.outlookMin}`, clear: { outlookMin: "" } });
  if (d.killsPerSetMin) out.push({ key: "kps", label: `Kills/set ≥${d.killsPerSetMin}`, clear: { killsPerSetMin: "" } });
  if (d.blocksPerSetMin) out.push({ key: "bps", label: `Blocks/set ≥${d.blocksPerSetMin}`, clear: { blocksPerSetMin: "" } });
  if (d.acesPerSetMin) out.push({ key: "aps", label: `Aces/set ≥${d.acesPerSetMin}`, clear: { acesPerSetMin: "" } });
  if (d.digsPerSetMin) out.push({ key: "dps", label: `Digs/set ≥${d.digsPerSetMin}`, clear: { digsPerSetMin: "" } });
  if (d.hitPctMin) out.push({ key: "hit", label: `Hit% ≥${d.hitPctMin}`, clear: { hitPctMin: "" } });
  if (d.q) out.push({ key: "q", label: `“${d.q}”`, clear: { q: "" } });
  return out;
}
