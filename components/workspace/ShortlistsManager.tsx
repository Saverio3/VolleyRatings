"use client";
import { useState, useTransition, useRef } from "react";
import { useRouter } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";
import { Plus, Search, X, Trash2, Loader2, Pencil, Users } from "lucide-react";
import { Flag } from "@/components/ui/Flag";
import { ClubCrest } from "@/components/ui/ClubCrest";
import type { ShortlistFull } from "@/lib/workspace-reads";
import { createShortlist, renameShortlist, recolorShortlist, deleteShortlist, addToList, removeFromList, setListNote, shareShortlistWithTeam } from "@/lib/actions/workspace";

const COLORS = ["#22E07A", "#FFB224", "#3884FF", "#7C5CFF", "#22E1B4", "#FF5A5F", "#8A94A6"];
function tc(s: string) { return s.replace(/\b([A-ZÀ-Þ][A-ZÀ-Þ'’-]{1,})\b/g, (w) => w[0] + w.slice(1).toLowerCase()); }

export function ShortlistsManager({ lists }: { lists: ShortlistFull[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [activeId, setActiveId] = useState<string | null>(lists[0]?.id ?? null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<any[]>([]);
  const [editName, setEditName] = useState<string | null>(null);
  const noteDrafts = useRef<Record<string, string>>({});

  const active = lists.find((l) => l.id === activeId) ?? lists[0] ?? null;
  const run = (fn: () => Promise<any>) => start(async () => { await fn(); router.refresh(); });

  async function search(v: string) {
    setQ(v);
    if (v.trim().length < 2) { setHits([]); return; }
    const r = await fetch(`/api/search?q=${encodeURIComponent(v)}`);
    setHits((await r.json()).results ?? []);
  }
  function newList() {
    start(async () => {
      const r = await createShortlist("New list", COLORS[lists.length % COLORS.length]);
      router.refresh(); if (r.id) setActiveId(r.id);
    });
  }

  if (!lists.length) {
    return (
      <button onClick={newList} disabled={pending} className="card-elevated hover-lift flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-12 text-sm text-muted">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Create your first shortlist
      </button>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
      {/* lists sidebar */}
      <aside className="card-elevated h-max rounded-2xl p-3">
        <div className="space-y-1">
          {lists.map((l) => (
            <button key={l.id} onClick={() => setActiveId(l.id)}
              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm ${l.id === active?.id ? "bg-surface2" : "hover:bg-surface2/50"}`}>
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: l.color }} />
              <span className="min-w-0 flex-1 truncate font-medium">{l.name}</span>
              {!l.owned && <Users className="h-3 w-3 shrink-0 text-azure" />}
              <span className="text-xs text-muted">{l.players.length}</span>
            </button>
          ))}
        </div>
        <button onClick={newList} disabled={pending} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line px-3 py-2.5 text-sm text-muted hover:border-volt/50 hover:text-volt">
          <Plus className="h-4 w-4" /> New list
        </button>
      </aside>

      {/* active list */}
      {active && (
        <div className="min-w-0">
          <div className="card-elevated rounded-2xl p-5">
            {/* header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: active.color }} />
                {active.owned && editName !== null && activeId === active.id ? (
                  <input autoFocus defaultValue={active.name} onBlur={(e) => { setEditName(null); if (e.target.value.trim() && e.target.value !== active.name) run(() => renameShortlist(active.id, e.target.value)); }}
                    onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                    className="h-9 rounded-lg border border-line bg-surface px-2 font-display text-xl font-bold focus:border-volt" />
                ) : active.owned ? (
                  <button onClick={() => setEditName(active.id)} className="group flex items-center gap-1.5">
                    <h2 className="truncate font-display text-xl font-bold">{active.name}</h2>
                    <Pencil className="h-3.5 w-3.5 text-muted opacity-0 group-hover:opacity-100" />
                  </button>
                ) : (
                  <h2 className="truncate font-display text-xl font-bold">{active.name}</h2>
                )}
                <span className="text-sm text-muted">· {active.players.length}</span>
              </div>
              <div className="flex items-center gap-2">
                {active.owned ? (
                  <>
                    <div className="flex items-center gap-1">
                      {COLORS.map((c) => (
                        <button key={c} onClick={() => run(() => recolorShortlist(active.id, c))} aria-label="Set colour"
                          className={`h-5 w-5 rounded-full ring-2 ${active.color === c ? "ring-fg" : "ring-transparent"}`} style={{ background: c }} />
                      ))}
                    </div>
                    <button onClick={() => run(() => shareShortlistWithTeam(active.id, !active.shared))} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${active.shared ? "bg-azure/15 text-azure" : "chip hover:text-azure"}`}><Users className="h-3.5 w-3.5" /> {active.shared ? "Shared" : "Share"}</button>
                    <button onClick={() => { if (confirm(`Delete "${active.name}"?`)) run(() => deleteShortlist(active.id)); }} className="text-muted hover:text-danger" aria-label="Delete list"><Trash2 className="h-4 w-4" /></button>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-azure/15 px-2.5 py-1 text-xs font-semibold text-azure"><Users className="h-3.5 w-3.5" /> Shared with you</span>
                )}
              </div>
            </div>

            {/* add player */}
            {active.owned && <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input value={q} onChange={(e) => search(e.target.value)} placeholder="Search a player to add…" className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-volt" />
              {hits.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-72 overflow-auto rounded-xl border border-line bg-surface shadow-xl">
                  {hits.map((h) => (
                    <button key={h.slug} onClick={() => { setQ(""); setHits([]); run(() => addToList(active.id, h.slug)); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-surface2">
                      {h.country && <Flag country={h.country} size={15} />}<span className="flex-1 truncate">{tc(h.name)}</span><span className="text-xs text-muted">{h.position} · {h.club}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>}

            {/* players */}
            <div className="mt-4 space-y-2">
              {active.players.length === 0 && <p className="py-8 text-center text-sm text-muted">No players yet. Search above to add some.</p>}
              {active.players.map((p) => (
                <div key={p.slug} className="rounded-xl border border-line bg-surface2/40 p-3">
                  <div className="flex items-center gap-3">
                    <Link href={`/players/${p.slug}`} className="flex min-w-0 flex-1 items-center gap-2">
                      {p.nationality && <Flag country={p.nationality} size={18} />}
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold hover:text-volt">{tc(p.name)}</span>
                        <span className="flex items-center gap-1 truncate text-xs text-muted">{p.position ? `${p.position} · ` : ""}<ClubCrest name={p.club ?? ""} logoUrl={p.logoUrl} size={13} /> {p.club ?? "—"}</span>
                      </span>
                    </Link>
                    {p.rating != null && <span className="font-display text-lg font-extrabold text-volt">{Math.round(p.rating)}</span>}
                    {active.owned && <button onClick={() => run(() => removeFromList(active.id, p.slug))} className="text-muted hover:text-danger"><X className="h-4 w-4" /></button>}
                  </div>
                  {active.owned ? (
                    <input defaultValue={p.note} placeholder="Add a note…" onChange={(e) => (noteDrafts.current[p.slug] = e.target.value)}
                      onBlur={() => { const v = noteDrafts.current[p.slug]; if (v != null && v !== p.note) run(() => setListNote(active.id, p.slug, v)); }}
                      className="mt-2 h-8 w-full rounded-lg border border-line bg-surface px-2.5 text-xs focus:border-volt" />
                  ) : p.note ? <p className="mt-2 text-xs text-muted">{p.note}</p> : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {pending && <div className="pointer-events-none fixed bottom-4 right-4 rounded-full bg-surface px-3 py-1.5 text-xs text-muted shadow-lg"><Loader2 className="inline h-3 w-3 animate-spin" /> saving…</div>}
    </div>
  );
}
