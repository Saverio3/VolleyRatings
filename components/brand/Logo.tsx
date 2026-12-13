import { cn } from "@/lib/utils";

type Tone = "auto" | "light" | "dark";
// auto → follows theme; light → dark text (for light backgrounds); dark → white text (for dark backgrounds)
const toneText: Record<Tone, string> = { auto: "text-fg", light: "text-navy", dark: "text-white" };

/**
 * VolleyRatings mark (navy VR monogram + volt star). The artwork sits on a white
 * rounded tile so it reads crisply on both light and dark themes.
 */
export function LogoMark({ className, plain = false }: { className?: string; plain?: boolean }) {
  if (plain) {
    // transparent artwork, no tile — place on your own background
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/vr-mark-plain.svg" alt="VolleyRatings" className={cn("h-9 w-9", className)} />;
  }
  return (
    <span className={cn("grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-white ring-1 ring-line/60", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/vr-mark-plain.svg" alt="VolleyRatings" className="h-[82%] w-[82%]" />
    </span>
  );
}

export function Logo({ className, wordmark = true, tone = "auto" }: { className?: string; wordmark?: boolean; tone?: Tone }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {wordmark && (
        <span className={cn("font-display text-[1.15rem] font-extrabold tracking-tight", toneText[tone])}>
          Volley<span className="text-volt">Ratings</span>
        </span>
      )}
    </span>
  );
}
