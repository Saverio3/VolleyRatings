import { toISO2 } from "@/lib/ui/flags";

/**
 * Self-hosted country flag (flag-icons), circular by default for a consistent,
 * professional look across nationalities, leagues and clubs. Falls back to a
 * neutral disc when the country can't be resolved.
 */
export function Flag({ country, size = 18, square = false, className = "" }: { country?: string | null; size?: number; square?: boolean; className?: string }) {
  const iso = toISO2(country);
  const radius = square ? Math.round(size * 0.22) : size;
  const base = { width: size, height: size, borderRadius: radius } as const;
  if (!iso) {
    return (
      <span
        aria-hidden
        className={`inline-block shrink-0 bg-surface2 ring-1 ring-line/70 ${className}`}
        style={base}
      />
    );
  }
  return (
    <span
      role="img"
      aria-label={country ?? iso}
      className={`fi fi-${iso} fis inline-block shrink-0 bg-cover bg-center ring-1 ring-line/70 ${className}`}
      style={base}
    />
  );
}
