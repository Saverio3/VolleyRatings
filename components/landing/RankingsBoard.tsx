"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

export type BoardRow = { slug: string; name: string; position: string; league: string; rating: number | null };
export type BoardData = Record<"all" | "OH" | "OPP" | "MB" | "S" | "L", BoardRow[]>;

const TABS: { key: keyof BoardData; label: string }[] = [
  { key: "all", label: "Overall" },
  { key: "OH", label: "Outside hitters" },
  { key: "OPP", label: "Opposites" },
  { key: "MB", label: "Middles" },
  { key: "S", label: "Setters" },
  { key: "L", label: "Liberos" },
];
const POS: Record<string, string> = { OH: "OH", OPP: "OPP", MB: "MB", S: "S", L: "L", DS: "DS" };

/** Title-case ALL-CAPS surname tokens coming from the data feed (e.g. "ANTROPOVA Ekaterina"). */
function tc(s: string) {
  return s.replace(/\b([A-ZÀ-Þ][A-ZÀ-Þ'’-]{1,})\b/g, (w) => w[0] + w.slice(1).toLowerCase());
}
function ratingClass(v: number | null) {
  if (v == null) return "text-muted";
  if (v >= 95) return "text-amber bg-amber/10 ring-1 ring-amber/40";
  if (v >= 90) return "text-volt bg-volt/10 ring-1 ring-volt/40";
  return "text-azure bg-azure/10 ring-1 ring-azure/40";
}

export function RankingsBoard({ women, men }: { women: BoardData; men: BoardData }) {
  const [gender, setGender] = useState<"women" | "men">("women");
  const [tab, setTab] = useState<keyof BoardData>("all");
  const rows = (gender === "women" ? women : men)[tab] ?? [];

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* gender toggle */}
        <div className="inline-flex rounded-xl border border-line bg-surface2 p-1">
          {(["women", "men"] as const).map((g) => (
            <button
              key={g}
              onClick={() => setGender(g)}
              aria-pressed={gender === g}
              className={`rounded-lg px-5 py-2 text-sm font-bold capitalize transition-colors ${gender === g ? "bg-volt text-[#06130B]" : "text-muted hover:text-fg"}`}
            >
              {g}
            </button>
          ))}
        </div>
        {/* position tabs */}
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 sm:pb-0">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              aria-pressed={tab === t.key}
              className={`shrink-0 rounded-full border px-3.5 py-2 text-[0.8rem] font-semibold transition-colors ${
                tab === t.key ? "border-volt text-fg ring-1 ring-inset ring-volt" : "border-line bg-surface2 text-muted hover:text-fg"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card-elevated mt-5 overflow-hidden">
        <div className="grid grid-cols-[2.2rem_1fr_auto] items-center gap-3 border-b border-line px-4 py-3 text-xs font-semibold text-muted sm:grid-cols-[2.5rem_1fr_3.5rem_9rem_5rem] sm:px-5">
          <span>#</span>
          <span>Player</span>
          <span className="hidden sm:block">Pos</span>
          <span className="hidden sm:block">League</span>
          <span className="justify-self-end sm:text-right">Rating</span>
        </div>
        {rows.map((p, i) => (
          <Link
            key={p.slug + i}
            href={`/players/${p.slug}`}
            className="grid grid-cols-[2.2rem_1fr_auto] items-center gap-3 border-b border-line px-4 py-3 transition-colors last:border-0 hover:bg-surface2 sm:grid-cols-[2.5rem_1fr_3.5rem_9rem_5rem] sm:px-5"
          >
            <span className={`text-center font-display text-lg font-extrabold ${i < 3 ? "text-amber" : "text-muted"}`}>{i + 1}</span>
            <span className="min-w-0">
              <span className="block truncate font-semibold text-fg">{tc(p.name)}</span>
              <span className="block text-xs text-muted sm:hidden">{POS[p.position] ?? p.position} · {p.league}</span>
            </span>
            <span className="hidden text-xs font-bold text-volt sm:block">{POS[p.position] ?? p.position}</span>
            <span className="hidden truncate text-sm text-muted sm:block">{p.league}</span>
            <span className={`num justify-self-end rounded-lg px-2.5 py-1 text-center font-display text-lg font-extrabold sm:text-right ${ratingClass(p.rating)}`}>
              {p.rating != null ? p.rating.toFixed(1) : "—"}
            </span>
          </Link>
        ))}
        <div className="flex items-center justify-between px-4 py-3 text-sm sm:px-5">
          <span className="text-muted">{tab === "all" ? "Top 10" : `Top ${rows.length}`} · {gender === "women" ? "Women" : "Men"}</span>
          <Link href="/rankings" className="inline-flex items-center gap-1 font-semibold text-volt hover:underline">
            See full rankings <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
