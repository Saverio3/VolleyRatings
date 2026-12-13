/** Labelled percentile/value bar used across player profiles. */
export function StatBar({
  label, value, display, color = "var(--volt)", max = 100,
}: { label: string; value: number; display?: string; color?: string; max?: number }) {
  const w = Math.max(2, Math.min(100, (value / max) * 100));
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-muted">{label}</span>
        <span className="font-semibold tabular-nums">{display ?? value}</span>
      </div>
      <div className="h-2 rounded-full bg-surface2 overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${w}%`, background: `rgb(${color})` }} />
      </div>
    </div>
  );
}
