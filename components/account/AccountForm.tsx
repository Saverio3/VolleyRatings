"use client";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { Loader2, Check, Search } from "lucide-react";
import { localeNames, locales } from "@/i18n/routing";
import { updateAccount } from "@/lib/actions/workspace";

export function AccountForm({
  initialName, initialLocale, initialClub,
}: { initialName: string; initialLocale: string; initialClub: { slug: string; name: string } | null }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [locale, setLocale] = useState(initialLocale);
  const [club, setClub] = useState(initialClub);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<any[]>([]);
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);

  async function searchClub(v: string) {
    setQ(v);
    if (v.trim().length < 2) { setHits([]); return; }
    const r = await fetch(`/api/clubs?q=${encodeURIComponent(v)}`);
    setHits((await r.json()).results);
  }

  function save() {
    setDone(false);
    start(async () => {
      await updateAccount({ fullName: name, locale, clubSlug: club?.slug ?? null });
      setDone(true);
      router.refresh();
    });
  }

  const input = "h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-volt";
  return (
    <div className="space-y-5">
      <div>
        <label className="mb-1.5 block text-sm font-medium">Name</label>
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium">Preferred language</label>
        <select className={input} value={locale} onChange={(e) => setLocale(e.target.value)}>
          {locales.map((l) => <option key={l} value={l}>{localeNames[l]}</option>)}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium">Your team</label>
        {club ? (
          <div className="flex items-center justify-between rounded-lg border border-line bg-surface px-3 py-2.5 text-sm">
            <span className="font-medium">{club.name}</span>
            <button onClick={() => setClub(null)} className="text-muted hover:text-danger">Change</button>
          </div>
        ) : (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input className={`${input} pl-9`} placeholder="Search your club (optional)" value={q} onChange={(e) => searchClub(e.target.value)} />
            {hits.length > 0 && (
              <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-line bg-surface shadow-xl">
                {hits.map((h) => (
                  <button key={h.slug} onClick={() => { setClub(h); setHits([]); setQ(""); }} className="block w-full px-3 py-2 text-left text-sm hover:bg-surface2">{h.name}</button>
                ))}
              </div>
            )}
          </div>
        )}
        <p className="mt-1.5 text-xs text-muted">Used to tailor your dashboard and squad tools. You can change this anytime.</p>
      </div>

      <button onClick={save} disabled={pending} className="btn btn-primary h-11 px-5 text-sm">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : done ? <Check className="h-4 w-4" /> : null}
        {done ? "Saved" : "Save changes"}
      </button>
    </div>
  );
}
