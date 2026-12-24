import { Link } from "@/i18n/navigation";
import type { Player } from "@/lib/data/types";
import { RatingBadge } from "@/components/ui/RatingBadge";
import { PositionChip } from "@/components/ui/PositionChip";
import { Flag } from "@/components/ui/Flag";
import { ClubCrest } from "@/components/ui/ClubCrest";

function tc(s: string) { return s.replace(/\b([A-ZÀ-Þ][A-ZÀ-Þ'’-]{1,})\b/g, (w) => w[0] + w.slice(1).toLowerCase()); }

export function PlayerCard({ player, rank }: { player: Player; rank?: number }) {
  const p = player;
  return (
    <Link href={`/players/${p.slug}`} className="card-elevated hover-lift group relative flex flex-col gap-4 p-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          {rank != null && <span className="font-display text-sm font-bold text-muted">#{rank}</span>}
          <PositionChip position={p.position} />
        </div>
        <RatingBadge rating={p.rating} size={48} />
      </div>

      <div className="flex items-center gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-surface2 font-display text-sm font-bold text-muted">
          {p.name.split(" ").map((s) => s[0]).slice(0, 2).join("")}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {p.nationality && <Flag country={p.nationality} size={16} />}
            <span className="truncate font-display font-bold tracking-tight group-hover:text-volt">{tc(p.name)}</span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted">
            <ClubCrest name={p.club.name} logoUrl={p.club.logoUrl} size={16} />
            <span className="truncate">{p.club.name}</span>
          </div>
          <div className="mt-0.5 truncate text-xs text-muted">{p.league.name}</div>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-sm">
        <div>
          <div className="text-xs text-muted">Hitting %</div>
          <div className="num font-semibold">{(p.stats.killPct * 100).toFixed(1)}%</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted">Percentile</div>
          <div className="num font-semibold">{p.percentile != null ? `Top ${Math.max(1, 100 - p.percentile)}%` : "–"}</div>
        </div>
      </div>
    </Link>
  );
}
