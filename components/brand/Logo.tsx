import { cn } from "@/lib/utils";

/**
 * VolleyRatings mark — a geometric two-tone "V" (navy + volt green) that reads as
 * a rising rating. Hand-coded SVG so it's crisp at any size and themeable.
 */
export function LogoMark({ className, withBadge = true }: { className?: string; withBadge?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("h-8 w-8", className)} role="img" aria-label="VolleyRatings">
      {withBadge && <rect x="1.5" y="1.5" width="45" height="45" rx="12" className="fill-navy" />}
      {/* left limb of the V */}
      <path d="M13 13 L24 35" fill="none" stroke="rgb(var(--fg))" strokeWidth="5.4" strokeLinecap="round" />
      {/* right limb — volt accent */}
      <path d="M35 13 L24 35" fill="none" stroke="rgb(var(--volt))" strokeWidth="5.4" strokeLinecap="round" />
      {/* data point */}
      <circle cx="35" cy="13" r="3.4" className="fill-volt" />
    </svg>
  );
}

export function Logo({ className, wordmark = true }: { className?: string; wordmark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="h-8 w-8" />
      {wordmark && (
        <span className="font-display text-[1.15rem] font-extrabold tracking-tight text-fg">
          Volley<span className="text-volt">Ratings</span>
        </span>
      )}
    </span>
  );
}
