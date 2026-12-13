import { cn } from "@/lib/utils";

/** Club badge: the club's logo when we have one, otherwise an initials monogram. */
export function ClubCrest({
  name, logoUrl, size = 18, className,
}: { name: string; logoUrl?: string | null; size?: number; className?: string }) {
  if (logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logoUrl} alt={name} width={size} height={size} className={cn("shrink-0 rounded-sm object-contain", className)} style={{ width: size, height: size }} />;
  }
  const initials = name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  return (
    <span
      className={cn("inline-grid shrink-0 place-items-center rounded-sm bg-surface2 font-bold text-muted", className)}
      style={{ width: size, height: size, fontSize: size * 0.45 }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
