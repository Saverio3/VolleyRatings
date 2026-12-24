import { cn } from "@/lib/utils";

/**
 * Club badge as a small round icon: the club's logo when we have one (shown on a
 * neutral disc so any logo reads on dark or light), otherwise an initials monogram.
 * Logos are third-party trademarks shown for identification only (see Terms).
 */
export function ClubCrest({
  name, logoUrl, size = 18, className,
}: { name: string; logoUrl?: string | null; size?: number; className?: string }) {
  if (logoUrl) {
    return (
      <span
        className={cn("inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-1 ring-line/70", className)}
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt={name} loading="lazy" className="object-contain" style={{ width: size * 0.78, height: size * 0.78 }} />
      </span>
    );
  }
  const initials = name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  return (
    <span
      className={cn("inline-grid shrink-0 place-items-center rounded-full bg-surface2 font-bold text-muted ring-1 ring-line/70", className)}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
