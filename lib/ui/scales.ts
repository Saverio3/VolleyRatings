import type { Position } from "@/lib/data/types";

/** Rating → colour band (CSS var tokens), elite-first. */
export function ratingBand(r: number | null): { color: string; label: string } {
  if (r == null) return { color: "var(--muted)", label: "Unrated" };
  if (r >= 85) return { color: "var(--volt)", label: "Elite" };
  if (r >= 70) return { color: "var(--azure)", label: "Strong" };
  if (r >= 55) return { color: "var(--amber)", label: "Solid" };
  return { color: "var(--muted)", label: "Developing" };
}

export const POSITIONS: Position[] = ["OH", "OPP", "MB", "S", "L", "DS"];

export const positionMeta: Record<Position, { label: string; full: string; color: string }> = {
  OH: { label: "OH", full: "Outside Hitter", color: "var(--azure)" },
  OPP: { label: "OPP", full: "Opposite", color: "var(--amber)" },
  MB: { label: "MB", full: "Middle Blocker", color: "var(--volt)" },
  S: { label: "S", full: "Setter", color: "139 123 255" },
  L: { label: "L", full: "Libero", color: "var(--danger)" },
  DS: { label: "DS", full: "Defensive Specialist", color: "var(--muted)" },
};

/** flagcdn expects lowercase ISO-3166-1 alpha-2. */
export function flagUrl(country?: string | null): string | null {
  if (!country || country.length !== 2) return null;
  return `https://flagcdn.com/${country.toLowerCase()}.svg`;
}

/** Normalise a per-position stat profile to 0–100 for radar/bars (cohort-relative done upstream). */
export function pct(n: number, max: number): number {
  if (!max) return 0;
  return Math.max(0, Math.min(100, Math.round((n / max) * 100)));
}
