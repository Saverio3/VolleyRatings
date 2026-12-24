import { Link } from "@/i18n/navigation";
import type { Player } from "@/lib/data/types";
import { RatingBadge } from "@/components/ui/RatingBadge";
import { PositionChip } from "@/components/ui/PositionChip";
import { Flag } from "@/components/ui/Flag";
import { ClubCrest } from "@/components/ui/ClubCrest";

function tc(s: string) { return s.replace(/\b([A-ZÀ-Þ][A-ZÀ-Þ'’-]{1,})\b/g, (w) => w[0] + w.slice(1).toLowerCase()); }

export function RankRow({ player, rank }: { player: Player; rank: number }) {
  const p = player;
  return (
    <Link
      href={`/players/${p.slug}`}
      className="group grid grid-cols-[2rem_1fr_auto] items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-surface2 sm:grid-cols-[2.5rem_1fr_6rem_6rem_auto]"
    >
      <span className="text-center font-display text-sm font-bold text-muted tabular-nums">{rank}</span>
      <span className="flex min-w-0 items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface2 text-xs font-bold text-muted">
          {p.name.split(" ").map((s) => s[0]).slice(0, 2).join("")}
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5">
            {p.nationality && <Flag country={p.nationality} />}
            <span className="truncate font-medium group-hover:text-volt">{tc(p.name)}</span>
          </span>
          <span className="flex items-center gap-1.5 truncate text-xs text-muted">
            <ClubCrest name={p.club.name} logoUrl={p.club.logoUrl} size={14} /> {p.club.name}
          </span>
        </span>
      </span>
      <span className="hidden sm:block"><PositionChip position={p.position} /></span>
      <span className="hidden text-sm text-muted tabular-nums sm:block">{(p.stats.killPct * 100).toFixed(1)}%</span>
      <RatingBadge rating={p.rating} size={40} />
    </Link>
  );
}
