"use client";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { NotebookPen, Lock, Trash2, Loader2 } from "lucide-react";
import { addScoutNote, deleteScoutNote } from "@/lib/actions/workspace";

type Note = { id: string; body: string; createdAt: string };

export function ScoutNotes({
  slug, initial, canUse, authed,
}: { slug: string; initial: Note[]; canUse: boolean; authed: boolean }) {
  const [notes, setNotes] = useState<Note[]>(initial);
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();

  if (!authed) {
    return (
      <Card>
        <p className="text-sm text-muted">Sign in to keep private scouting notes on this player.</p>
        <a href="/login" className="btn btn-ghost mt-3 h-9 px-4 text-sm">Sign in</a>
      </Card>
    );
  }
  if (!canUse) {
    return (
      <Card>
        <div className="flex items-center gap-2 text-amber"><Lock className="h-4 w-4" /> <span className="text-sm font-medium">Scout notes are a Pro feature</span></div>
        <p className="mt-2 text-sm text-muted">Keep private, timestamped notes on every player you track.</p>
        <a href="/pricing" className="btn btn-primary mt-3 h-9 px-4 text-sm">Upgrade to Pro</a>
      </Card>
    );
  }

  function add() {
    if (!body.trim()) return;
    const text = body.trim();
    start(async () => {
      const r = await addScoutNote(slug, text);
      if (r.ok) {
        setNotes((n) => [{ id: `tmp-${Date.now()}`, body: text, createdAt: new Date().toISOString() }, ...n]);
        setBody("");
        router.refresh();
      }
    });
  }
  function remove(id: string) {
    setNotes((n) => n.filter((x) => x.id !== id));
    start(async () => { await deleteScoutNote(id); router.refresh(); });
  }

  return (
    <Card>
      <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-bold"><NotebookPen className="h-5 w-5 text-volt" /> Scout notes</h2>
      <div className="flex gap-2">
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={2} placeholder="Add a private note…"
          className="min-h-[44px] flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-sm focus:border-volt" />
        <button onClick={add} disabled={pending || !body.trim()} className="btn btn-primary h-auto px-4 text-sm">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}
        </button>
      </div>
      <ul className="mt-4 space-y-2">
        {notes.map((n) => (
          <li key={n.id} className="group flex items-start justify-between gap-3 rounded-lg bg-surface2 px-3 py-2 text-sm">
            <span className="whitespace-pre-wrap">{n.body}</span>
            <button onClick={() => remove(n.id)} className="shrink-0 text-muted opacity-0 transition-opacity hover:text-danger group-hover:opacity-100"><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
        {notes.length === 0 && <li className="text-sm text-muted">No notes yet.</li>}
      </ul>
    </Card>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <section className="card rounded-3xl p-5">{children}</section>;
}
