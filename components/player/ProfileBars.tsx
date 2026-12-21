export type RadarDatum = { metric: string; value: number };

/** Percentile-within-position profile, as labelled horizontal bars (0–100). */
export function ProfileBars({ data }: { data: RadarDatum[] }) {
  if (!data.length) return <p className="text-sm text-muted">Not enough data to profile this player yet.</p>;
  return (
    <div className="space-y-3">
      {data.map((d) => {
        const v = Math.max(0, Math.min(100, Math.round(d.value)));
        return (
          <div key={d.metric} className="flex items-center gap-3">
            <span className="w-20 shrink-0 text-sm text-muted">{d.metric}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface2">
              <div className="h-full rounded-full bg-brand-gradient" style={{ width: `${Math.max(2, v)}%` }} />
            </div>
            <span className="num w-8 shrink-0 text-right text-sm font-semibold">{v}</span>
          </div>
        );
      })}
    </div>
  );
}
