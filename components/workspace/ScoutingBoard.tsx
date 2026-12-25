"use client";
import { useState, useTransition, useRef } from "react";
import { useRouter } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";
import { Search, X, Save, Loader2, Check, Trash2, Plus, GripVertical } from "lucide-react";
import { Flag } from "@/components/ui/Flag";
import { saveShadowTeam, updateShadowTeam, deleteShadowTeam } from "@/lib/actions/workspace";

type Card = { slug: string; name: string; country: string | null; rating: number | null; position: string; status: string };
type RoleKey = "oh" | "mb" | "opp" | "s" | "l";
type Slots = Record<RoleKey, Card[]>;

const ROLES: { key: RoleKey; label: string; pos: string }[] = [
  { key: "oh", label: "Outside Hitters", pos: "OH" },
  { key: "mb", label: "Middle Blockers", pos: "MB" },
  { key: "opp", label: "Opposite", pos: "OPP" },
  { key: "s", label: "Setter", pos: "S" },
  { key: "l", label: "Libero", pos: "L" },
];
const STATUSES = [
  { key: "starter", label: "Starter", color: "var(--volt)" },
  { key: "rotation", label: "Rotation", color: "var(--amber)" },
  { key: "target", label: "Top target", color: "var(--azure)" },
  { key: "watch", label: "Watching", color: "139 123 255" },
  { key: "signing", label: "New signing", color: "34 225 180" },
];
const statusColor = (s: string) => STATUSES.find((x) => x.key === s)?.color ?? "var(--muted)";
const posToRole = (p: string): RoleKey => (p === "MB" ? "mb" : p === "OPP" ? "opp" : p === "S" ? "s" : p === "L" || p === "DS" ? "l" : "oh");
function tc(s: string) { return s.replace(/\b([A-ZÀ-Þ][A-ZÀ-Þ'’-]{1,})\b/g, (w) => w[0] + w.slice(1).toLowerCase()); }

function normalize(raw: any): Slots {
  const out: Slots = { oh: [], mb: [], opp: [], s: [], l: [] };
  if (!raw || typeof raw !== "object") return out;
  const card = (v: any, roleHint?: RoleKey): Card => ({
    slug: v.slug, name: v.name, country: v.country ?? null, rating: v.rating ?? null,
    position: v.position ?? (roleHint ? ROLES.find((r) => r.key === roleHint)!.pos : "OH"),
    status: v.status ?? "target",
  });
  if (ROLES.some((r) => Array.isArray(raw[r.key]))) {
    for (const r of ROLES) out[r.key] = (raw[r.key] ?? []).filter((v: any) => v?.slug).map((v: any) => card(v, r.key));
  } else {
    // migrate legacy { oh1:{...}, mb2:{...} } single-slot shape
    for (const [k, v] of Object.entries(raw)) {
      if (!(v as any)?.slug) continue;
      const role: RoleKey = k.startsWith("mb") ? "mb" : k.startsWith("opp") ? "opp" : k === "s" ? "s" : k === "l" ? "l" : "oh";
      out[role].push(card(v, role));
    }
  }
  return out;
}

export function ScoutingBoard({ boardId, initialName, initialSlots }: { boardId?: string; initialName?: string; initialSlots?: any }) {
  const router = useRouter();
  const [name, setName] = useState(initialName || "New board");
  const [slots, setSlots] = useState<Slots>(normalize(initialSlots));
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  const [dragOver, setDragOver] = useState<RoleKey | null>(null);
  const dragRef = useRef<{ from: RoleKey | "__search"; card: Card } | null>(null);

  const all = ROLES.flatMap((r) => slots[r.key]);
  const starters = all.filter((c) => c.status === "starter" && c.rating != null);
  const avgPool = starters.length ? starters : all.filter((c) => c.rating != null);
  const avg = avgPool.length ? Math.round(avgPool.reduce((s, c) => s + (c.rating ?? 0), 0) / avgPool.length) : null;

  async function search(v: string) {
    setQ(v);
    if (v.trim().length < 2) { setHits([]); return; }
    setSearching(true);
    try { const r = await fetch(`/api/search?q=${encodeURIComponent(v)}`); setHits((await r.json()).results ?? []); }
    finally { setSearching(false); }
  }
  const addTo = (role: RoleKey, c: Card) => setSlots((s) => (s[role].some((x) => x.slug === c.slug) ? s : { ...s, [role]: [...s[role], c] }));
  const addHit = (h: any, role?: RoleKey) => addTo(role ?? posToRole(h.position), { slug: h.slug, name: h.name, country: h.country ?? null, rating: h.rating ?? null, position: h.position ?? "OH", status: "target" });
  const remove = (role: RoleKey, slug: string) => setSlots((s) => ({ ...s, [role]: s[role].filter((x) => x.slug !== slug) }));
  const cycleStatus = (role: RoleKey, slug: string) => setSlots((s) => ({ ...s, [role]: s[role].map((c) => c.slug === slug ? { ...c, status: STATUSES[(STATUSES.findIndex((x) => x.key === c.status) + 1) % STATUSES.length].key } : c) }));
  function drop(toRole: RoleKey) {
    const d = dragRef.current; dragRef.current = null; setDragOver(null);
    if (!d) return;
    if (d.from === "__search") { addTo(toRole, d.card); return; }
    if (d.from === toRole) return;
    setSlots((s) => ({ ...s, [d.from]: s[d.from as RoleKey].filter((x) => x.slug !== d.card.slug), [toRole]: s[toRole].some((x) => x.slug === d.card.slug) ? s[toRole] : [...s[toRole], d.card] }));
  }

  function save() {
    setSaved(false);
    start(async () => {
      const r = boardId ? await updateShadowTeam(boardId, name, slots) : await saveShadowTeam(name, "5-1", slots);
      if (r.ok) { setSaved(true); if (!boardId && r.id) router.push(`/dashboard/shadow-team?id=${r.id}`); else router.refresh(); }
      else if (r.error === "limit") alert("You've reached your plan's board limit.");
    });
  }
  function del() {
    if (!boardId || !confirm("Delete this board?")) return;
    start(async () => { await deleteShadowTeam(boardId); router.push("/dashboard/shadow-team"); });
  }

  return (
    <div>
      {/* toolbar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <input value={name} onChange={(e) => setName(e.target.value)}
          className="h-11 min-w-[200px] flex-1 rounded-lg border border-line bg-surface px-3 font-display text-lg font-bold focus:border-volt" />
        <div className="flex items-center gap-4">
          {avg != null && <div className="text-right"><div className="text-[0.7rem] uppercase tracking-wide text-muted">{starters.length ? "Starters avg" : "Squad avg"}</div><div className="font-display text-2xl font-extrabold tabular-nums text-volt">{avg}</div></div>}
          {boardId && <button onClick={del} disabled={pending} className="btn btn-ghost h-11 px-3 text-sm text-muted hover:text-danger"><Trash2 className="h-4 w-4" /></button>}
          <button onClick={save} disabled={pending} className="btn btn-primary h-11 px-5 text-sm">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saved ? "Saved" : "Save board"}
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        {/* ── Court ── */}
        <div className="card-elevated relative overflow-hidden rounded-3xl p-4 sm:p-6">
          {/* court backdrop */}
          <div className="pointer-events-none absolute inset-4 rounded-2xl border-2 border-volt/15" aria-hidden>
            <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-volt/15" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-volt/10" />
          </div>
          <div className="relative grid gap-3 sm:grid-cols-3">
            {ROLES.slice(0, 3).map((r) => <Zone key={r.key} role={r} cards={slots[r.key]} {...{ dragOver, setDragOver, drop, remove, cycleStatus, dragRef }} />)}
          </div>
          <div className="relative mt-3 grid gap-3 sm:grid-cols-2">
            {ROLES.slice(3).map((r) => <Zone key={r.key} role={r} cards={slots[r.key]} {...{ dragOver, setDragOver, drop, remove, cycleStatus, dragRef }} />)}
          </div>

          {/* legend */}
          <div className="relative mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line pt-3">
            {STATUSES.map((s) => (
              <span key={s.key} className="flex items-center gap-1.5 text-xs text-muted"><span className="h-2.5 w-2.5 rounded-full" style={{ background: `rgb(${s.color})` }} /> {s.label}</span>
            ))}
            <span className="ml-auto text-xs text-muted">Tap a colour dot to change status · drag cards between positions</span>
          </div>
        </div>

        {/* ── Interesting players panel ── */}
        <aside className="card-elevated h-max rounded-3xl p-5">
          <h3 className="mb-1 font-display text-sm font-bold uppercase tracking-wide">Interesting players</h3>
          <p className="mb-3 text-xs text-muted">Search and add targets to the board.</p>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            {searching && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted" />}
            <input value={q} onChange={(e) => search(e.target.value)} placeholder="Search any player…"
              className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-9 text-sm focus:border-volt" />
          </div>
          <div className="mt-3 space-y-1.5">
            {hits.map((h) => (
              <div key={h.slug} draggable
                onDragStart={() => { dragRef.current = { from: "__search", card: { slug: h.slug, name: h.name, country: h.country ?? null, rating: h.rating ?? null, position: h.position ?? "OH", status: "target" } }; }}
                className="flex cursor-grab items-center gap-2 rounded-lg border border-line bg-surface2/50 px-2.5 py-2 active:cursor-grabbing">
                {h.country && <Flag country={h.country} size={16} />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{tc(h.name)}</span>
                  <span className="block truncate text-[0.7rem] text-muted">{h.position} · {h.club}</span>
                </span>
                {h.rating != null && <span className="font-display text-sm font-bold text-volt">{Math.round(h.rating)}</span>}
                <button onClick={() => addHit(h)} className="grid h-7 w-7 place-items-center rounded-md bg-volt/15 text-volt hover:bg-volt/25" title={`Add to ${posToRole(h.position)}`}><Plus className="h-4 w-4" /></button>
              </div>
            ))}
            {q.length >= 2 && !hits.length && !searching && <p className="py-4 text-center text-sm text-muted">No players found.</p>}
            {q.length < 2 && <p className="py-6 text-center text-xs text-muted">Type at least 2 letters. Drag a result onto a position, or tap +.</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Zone({ role, cards, dragOver, setDragOver, drop, remove, cycleStatus, dragRef }: {
  role: { key: RoleKey; label: string; pos: string }; cards: Card[];
  dragOver: RoleKey | null; setDragOver: (r: RoleKey | null) => void; drop: (r: RoleKey) => void;
  remove: (r: RoleKey, slug: string) => void; cycleStatus: (r: RoleKey, slug: string) => void;
  dragRef: React.MutableRefObject<{ from: RoleKey | "__search"; card: Card } | null>;
}) {
  const on = dragOver === role.key;
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragOver(role.key); }}
      onDragLeave={() => setDragOver(null)}
      onDrop={(e) => { e.preventDefault(); drop(role.key); }}
      className={`rounded-2xl border p-3 transition-colors ${on ? "border-volt bg-volt/5" : "border-line bg-surface/60"}`}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wide text-fg">{role.label}</span>
        <span className="chip text-[0.65rem]">{role.pos}</span>
      </div>
      <div className="space-y-1.5">
        {cards.map((c) => (
          <div key={c.slug} draggable
            onDragStart={() => { dragRef.current = { from: role.key, card: c }; }}
            className="group flex items-center gap-2 rounded-lg border border-line bg-surface2/60 px-2 py-1.5">
            <button onClick={() => cycleStatus(role.key, c.slug)} title="Change status"
              className="h-6 w-1.5 shrink-0 rounded-full" style={{ background: `rgb(${statusColor(c.status)})` }} />
            <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-muted/50" />
            <Link href={`/players/${c.slug}`} className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 truncate text-sm font-medium hover:text-volt">
                {c.country && <Flag country={c.country} size={14} />}<span className="truncate">{tc(c.name)}</span>
              </span>
            </Link>
            {c.rating != null && <span className="font-display text-sm font-bold text-volt">{Math.round(c.rating)}</span>}
            <button onClick={() => remove(role.key, c.slug)} className="text-muted opacity-0 transition-opacity hover:text-danger group-hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
          </div>
        ))}
        {!cards.length && <div className={`grid h-14 place-items-center rounded-lg border border-dashed text-xs text-muted ${on ? "border-volt text-volt" : "border-line"}`}>Drop or add {role.pos}</div>}
      </div>
    </div>
  );
}
