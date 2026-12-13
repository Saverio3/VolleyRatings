"use client";
import { useState } from "react";
import { useRouter, usePathname } from "@/i18n/navigation";
import { Search } from "lucide-react";
import { Flag } from "@/components/ui/Flag";

export function ClubPicker({ placeholder = "Search a club…" }: { placeholder?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<any[]>([]);

  async function search(v: string) {
    setQ(v);
    if (v.trim().length < 2) { setHits([]); return; }
    const r = await fetch(`/api/clubs?q=${encodeURIComponent(v)}`);
    setHits((await r.json()).results);
  }

  return (
    <div className="relative mx-auto max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input value={q} onChange={(e) => search(e.target.value)} placeholder={placeholder}
        className="h-11 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-volt" />
      {hits.length > 0 && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-line bg-surface shadow-xl">
          {hits.map((h) => (
            <button key={h.slug} onClick={() => router.push(`${pathname}?club=${h.slug}`)}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-surface2">
              <Flag country={h.country} /> {h.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
