"use client";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";
import { Bell, BellOff, Search, Trash2, Plus, Loader2 } from "lucide-react";
import { createPlayerAlert, deleteAlert, toggleAlert } from "@/lib/actions/workspace";
import type { AlertRow } from "@/lib/workspace-reads";

function tc(s: string) { return s.replace(/\b([A-ZÀ-Þ][A-ZÀ-Þ'’-]{1,})\b/g, (w) => w[0] + w.slice(1).toLowerCase()); }

export function AlertsManager({ alerts, prefill }: { alerts: AlertRow[]; prefill?: { slug: string; name: string; rating: number | null } | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [picked, setPicked] = useState<{ slug: string; name: string } | null>(prefill ? { slug: prefill.slug, name: prefill.name } : null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<any[]>([]);
  const [mode, setMode] = useState<"threshold" | "change">("threshold");
  const [threshold, setThreshold] = useState("85");
  const [direction, setDirection] = useState<"above" | "below">("above");

  const run = (fn: () => Promise<any>) => start(async () => { await fn(); router.refresh(); });
  async function search(v: string) {
    setQ(v);
    if (v.trim().length < 2) { setHits([]); return; }
    const r = await fetch(`/api/search?q=${encodeURIComponent(v)}`);
    setHits((await r.json()).results ?? []);
  }
  function create() {
    if (!picked) return;
    const th = mode === "change" ? null : (threshold ? +threshold : null);
    run(async () => { await createPlayerAlert(picked.slug, th, direction); setPicked(null); setQ(""); });
  }

  return (
    <div className="space-y-6">
      {/* create */}
      <div className="card-elevated rounded-2xl p-5">
        <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wide"><Plus className="h-4 w-4 text-volt" /> New alert</h2>
        {!picked ? (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => search(e.target.value)} placeholder="Search a player to watch…" className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-volt" />
            {hits.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-auto rounded-xl border border-line bg-surface shadow-xl">
                {hits.map((h) => (
                  <button key={h.slug} onClick={() => { setPicked({ slug: h.slug, name: h.name }); setHits([]); setQ(""); }} className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-surface2">
                    <span className="truncate">{tc(h.name)}</span><span className="text-xs text-muted">{h.position} · {h.rating != null ? Math.round(h.rating) : ""}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <div className="rounded-lg bg-surface2 px-3 py-2 text-sm font-semibold">{tc(picked.name)} <button onClick={() => setPicked(null)} className="ml-1 text-muted hover:text-danger">✕</button></div>
            <div>
              <label className="mb-1 block text-xs text-muted">Trigger</label>
              <select value={mode} onChange={(e) => setMode(e.target.value as any)} className="h-9 rounded-lg border border-line bg-surface px-2 text-sm">
                <option value="threshold">VR crosses</option><option value="change">Any rating change</option>
              </select>
            </div>
            {mode === "threshold" && (
              <>
                <div>
                  <label className="mb-1 block text-xs text-muted">Direction</label>
                  <select value={direction} onChange={(e) => setDirection(e.target.value as any)} className="h-9 rounded-lg border border-line bg-surface px-2 text-sm">
                    <option value="above">rises to ≥</option><option value="below">drops to ≤</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted">VR</label>
                  <input type="number" value={threshold} onChange={(e) => setThreshold(e.target.value)} className="h-9 w-20 rounded-lg border border-line bg-surface px-2 text-sm" />
                </div>
              </>
            )}
            <button onClick={create} disabled={pending} className="btn btn-primary h-9 px-4 text-sm">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />} Create</button>
          </div>
        )}
      </div>

      {/* list */}
      {alerts.length === 0 ? (
        <div className="card-elevated rounded-2xl px-6 py-10 text-center text-muted">No alerts yet. Watch a player above, or hit “Alert me” on any profile.</div>
      ) : (
        <div className="space-y-2">
          {alerts.map((a) => (
            <div key={a.id} className={`card-elevated flex flex-wrap items-center gap-3 rounded-xl px-4 py-3 ${a.triggered ? "ring-1 ring-volt/40" : ""}`}>
              <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${a.triggered ? "bg-volt/15 text-volt" : "bg-surface2 text-muted"}`}>{a.active ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}</span>
              <div className="min-w-0 flex-1">
                <Link href={`/players/${a.slug}`} className="block truncate text-sm font-semibold hover:text-volt">{tc(a.label)}</Link>
                <div className="truncate text-xs text-muted">
                  {a.threshold != null ? `Alert when VR ${a.direction === "below" ? "≤" : "≥"} ${a.threshold}` : "Alert on any rating change"}
                  {a.current != null && <> · now <span className="font-semibold text-fg">{Math.round(a.current)}</span></>}
                </div>
              </div>
              {a.triggered && <span className="rounded-full bg-volt/15 px-2.5 py-1 text-xs font-bold text-volt">Triggered</span>}
              <button onClick={() => run(() => toggleAlert(a.id, !a.active))} className="text-xs text-muted hover:text-volt">{a.active ? "Pause" : "Resume"}</button>
              <button onClick={() => run(() => deleteAlert(a.id))} className="text-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}
      {pending && <div className="pointer-events-none fixed bottom-4 right-4 rounded-full bg-surface px-3 py-1.5 text-xs text-muted shadow-lg"><Loader2 className="inline h-3 w-3 animate-spin" /> …</div>}
    </div>
  );
}
