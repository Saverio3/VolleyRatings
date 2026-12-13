import { Link } from "@/i18n/navigation";
import type { Player } from "@/lib/data/types";
import { RatingBadge } from "@/components/ui/RatingBadge";
import { PositionChip } from "@/components/ui/PositionChip";
import { Flag } from "@/components/ui/Flag";

export function PlayerCard({ player }: { player: Player }) {
  const p = player;
  return (
    <Link
      href={`/players/${p.slug}`}
      className="card card-hover group relative flex flex-col gap-4 rounded-2xl p-4"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <PositionChip position={p.position} />
          {p.nationality && <Flag country={p.nationality} />}
        </div>
        <RatingBadge rating={p.rating} size={48} />
      </div>

      <div className="flex items-center gap-3">
        {/* photo placeholder — monogram tile (real photos are rights-restricted) */}
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-surface2 font-display text-sm font-bold text-muted">
          {p.name.split(" ").map((s) => s[0]).slice(0, 2).join("")}
        </div>
        <div className="min-w-0">
          <div className="truncate font-display font-semibold group-hover:text-volt">{p.name}</div>
          <div className="flex items-center gap-1.5 truncate text-sm text-muted">
            <Flag country={p.club.country} />
            <span className="truncate">{p.club.name}</span>
          </div>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-sm">
        <div>
          <div className="text-xs text-muted">Hitting %</div>
          <div className="font-semibold tabular-nums">{(p.stats.killPct * 100).toFixed(1)}%</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted">Percentile</div>
          <div className="font-semibold tabular-nums">{p.percentile != null ? `Top ${100 - p.percentile}%` : "–"}</div>
        </div>
      </div>
    </Link>
  );
}
