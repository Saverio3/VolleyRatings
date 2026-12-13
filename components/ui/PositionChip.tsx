import { positionMeta } from "@/lib/ui/scales";
import type { Position } from "@/lib/data/types";

export function PositionChip({ position, full = false }: { position: Position; full?: boolean }) {
  const m = positionMeta[position];
  return (
    <span
      className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold"
      style={{ color: `rgb(${m.color})`, background: `rgb(${m.color} / 0.12)` }}
      title={m.full}
    >
      {full ? m.full : m.label}
    </span>
  );
}
