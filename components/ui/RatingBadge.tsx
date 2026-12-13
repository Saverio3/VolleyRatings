import { ratingBand } from "@/lib/ui/scales";

type Props = { rating: number | null; size?: number; stroke?: number; showLabel?: boolean };

/** Circular rating ring, 0–100, coloured by band. Pure SVG — works in server components. */
export function RatingBadge({ rating, size = 56, stroke = 5, showLabel = false }: Props) {
  const { color, label } = ratingBand(rating);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = rating == null ? 0 : Math.max(0, Math.min(100, rating)) / 100;
  return (
    <div className="inline-flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--line))" strokeWidth={stroke} />
          <circle
            cx={size / 2} cy={size / 2} r={r} fill="none"
            stroke={`rgb(${color})`} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
          />
        </svg>
        <span
          className="absolute inset-0 grid place-items-center font-display font-bold tabular-nums"
          style={{ fontSize: size * 0.3, color: `rgb(${color})` }}
        >
          {rating == null ? "–" : Math.round(rating)}
        </span>
      </div>
      {showLabel && <span className="text-[11px] font-semibold" style={{ color: `rgb(${color})` }}>{label}</span>}
    </div>
  );
}
