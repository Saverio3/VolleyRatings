"use client";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Search, X, Save, Loader2, Check } from "lucide-react";
import type { Position } from "@/lib/data/types";
import { RatingBadge } from "@/components/ui/RatingBadge";
import { PositionChip } from "@/components/ui/PositionChip";
import { Flag } from "@/components/ui/Flag";
import { saveShadowTeam } from "@/lib/actions/workspace";

type Slot = { key: string; pos: Position; label: string };
type Pick = { slug: string; name: string; country: string; rating: number | null };

const FORMATION: Slot[] = [
  { key: "oh1", pos: "OH", label: "Outside 1" },
  { key: "oh2", pos: "OH", label: "Outside 2" },
  { key: "opp", pos: "OPP", label: "Opposite" },
  { key: "mb1", pos: "MB", label: "Middle 1" },
  { key: "mb2", pos: "MB", label: "Middle 2" },
  { key: "s", pos: "S", label: "Setter" },
  { key: "l", pos: "L", label: "Libero" },
];

export function ShadowTeamBuilder({
  initialName = "Shadow team", initialSlots = {},
}: { initialName?: string; initialSlots?: Record<string, Pick> }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [slots, setSlots] = useState<Record<string, Pick>>(initialSlots);
  const [active, setActive] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<any[]>([]);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);

  const filled = Object.values(slots).filter((p) => p?.rating != null);
  const avg = filled.length ? Math.round(filled.reduce((s, p) => s + (p.rating ?? 0), 0) / filled.length) : null;

  async function search(slot: Slot, v: string) {
    setQ(v);
    if (v.trim().length < 2) { setHits([]); return; }
    const r = await fetch(`/api/search?q=${encodeURIComponent(v)}&pos=${slot.pos}`);
    setHits((await r.json()).results);
  }
  function pick(key: string, p: any) {
    setSlots((s) => ({ ...s, [key]: { slug: p.slug, name: p.name, country: p.country, rating: p.rating } }));
    setActive(null); setQ(""); setHits([]);
  }
  function clear(key: string) { setSlots((s) => { const n = { ...s }; delete n[key]; return n; }); }

  function save() {
    setSaved(false);
    start(async () => {
      const r = await saveShadowTeam(name, "5-1", slots);
      if (r.ok) { setSaved(true); router.refresh(); }
    });
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <input value={name} onChange={(e) => setName(e.target.value)} className="h-11 rounded-lg border border-line bg-surface px-3 font-display text-lg font-bold focus:border-volt" />
        <div className="flex items-center gap-4">
          {avg != null && <div className="text-right"><div className="text-xs text-muted">Team avg</div><div className="font-display text-2xl font-bold tabular-nums">{avg}</div></div>}
          <button onClick={save} disabled={pending} className="btn btn-primary h-11 px-5 text-sm">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saved ? "Saved" : "Save team"}
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FORMATION.map((slot) => {
          const p = slots[slot.key];
          return (
            <div key={slot.key} className="card rounded-2xl p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted">{slot.label}</span>
                <PositionChip position={slot.pos} />
              </div>
              {p ? (
                <div className="flex items-center gap-3">
                  <RatingBadge rating={p.rating} size={40} />
                  <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 truncate font-medium"><Flag country={p.country} /> {p.name}</span></span>
                  <button onClick={() => clear(slot.key)} className="text-muted hover:text-danger"><X className="h-4 w-4" /></button>
                </div>
              ) : active === slot.key ? (
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input autoFocus value={q} onChange={(e) => search(slot, e.target.value)} placeholder={`Find a ${slot.pos}…`}
                    className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-volt" />
                  {hits.length > 0 && (
                    <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-line bg-surface shadow-xl">
                      {hits.map((h) => (
                        <button key={h.slug} onClick={() => pick(slot.key, h)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-surface2">
                          <Flag country={h.country} /> <span className="flex-1 truncate">{h.name}</span>
                          <span className="tabular-nums text-muted">{h.rating != null ? Math.round(h.rating) : ""}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <button onClick={() => { setActive(slot.key); setQ(""); setHits([]); }} className="flex h-10 w-full items-center justify-center rounded-lg border border-dashed border-line text-sm text-muted hover:border-volt/50 hover:text-volt">+ Add player</button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
