"use client";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { Sparkles, Loader2, ArrowRight } from "lucide-react";
import { RatingBadge } from "@/components/ui/RatingBadge";
import { PositionChip } from "@/components/ui/PositionChip";
import { Flag } from "@/components/ui/Flag";

const EXAMPLES = [
  "elite middle blockers in Serie A1",
  "strong outside hitters with high hitting %",
  "best setters",
  "reliable liberos",
];

export function SmartSearch() {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<{ explanation: string[]; results: any[] } | null>(null);

  async function run(query: string) {
    const term = query.trim();
    if (!term) return;
    setQ(term); setBusy(true); setData(null);
    try {
      const r = await fetch("/api/smart-search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: term }) });
      setData(await r.json());
    } finally { setBusy(false); }
  }

  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); run(q); }} className="flex gap-2 rounded-2xl border border-line bg-surface p-2 focus-within:border-volt/60">
        <Sparkles className="ml-2 mt-2.5 h-5 w-5 shrink-0 text-volt" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Describe the player you need…"
          className="h-11 w-full bg-transparent text-fg placeholder:text-muted focus:outline-none" />
        <button type="submit" disabled={busy} className="btn btn-primary h-11 px-5 text-sm">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES.map((e) => <button key={e} onClick={() => run(e)} className="chip hover:border-volt/50">{e}</button>)}
      </div>

      {data?.explanation && (
        <p className="mt-6 text-sm text-muted">Interpreted as: {data.explanation.map((x, i) => <span key={i} className="mr-1 inline-block rounded bg-surface2 px-2 py-0.5 text-xs">{x}</span>)}</p>
      )}

      {data && (
        <div className="mt-4 card divide-y divide-line rounded-2xl p-2">
          {data.results.length === 0 ? <p className="px-4 py-8 text-center text-muted">No matches — try different wording.</p> :
            data.results.map((p: any) => (
              <Link key={p.slug} href={`/players/${p.slug}`} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-surface2">
                <RatingBadge rating={p.rating} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium group-hover:text-volt">{p.name}</span>
                  <span className="flex items-center gap-1.5 text-xs text-muted"><Flag country={p.country} /> {p.club}</span>
                </span>
                <PositionChip position={p.position} />
                <ArrowRight className="h-4 w-4 text-muted" />
              </Link>
            ))}
        </div>
      )}
      <p className="mt-4 text-xs text-muted">Smart search is in beta — it maps your description to rating, position and league filters. Natural-language understanding will deepen over time.</p>
    </div>
  );
}
