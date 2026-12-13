import type { PlayerFilters, Position } from "@/lib/data/types";

const POS_WORDS: [RegExp, Position][] = [
  [/\b(outside|oh|wing\s?spiker)\b/i, "OH"],
  [/\b(opposite|opp|right\s?side)\b/i, "OPP"],
  [/\b(middle|mb|blocker)\b/i, "MB"],
  [/\b(setter|\bs\b)\b/i, "S"],
  [/\b(libero|\bl\b)\b/i, "L"],
  [/\b(defensive|ds)\b/i, "DS"],
];

/**
 * Rule-based natural-language → filters parser (the "smart search" beta).
 * Deterministic and transparent; an LLM pass can replace this later.
 */
export function parseSmartQuery(q: string, leagues: { slug: string; name: string }[]): {
  filters: PlayerFilters; explanation: string[];
} {
  const filters: PlayerFilters = { sort: "rating", pageSize: 24 };
  const why: string[] = [];

  for (const [re, pos] of POS_WORDS) {
    if (re.test(q)) { filters.position = pos; why.push(`position ${pos}`); break; }
  }

  const lg = leagues.find((l) => q.toLowerCase().includes(l.name.toLowerCase().split(" ")[0].toLowerCase()) || q.toLowerCase().includes(l.slug));
  if (lg) { filters.league = lg.slug; why.push(`league ${lg.name}`); }

  if (/\b(elite|world[-\s]?class|best|star)\b/i.test(q)) { filters.minRating = 82; why.push("rating ≥ 82"); }
  else if (/\b(strong|top|excellent)\b/i.test(q)) { filters.minRating = 72; why.push("rating ≥ 72"); }
  else if (/\b(solid|good|reliable)\b/i.test(q)) { filters.minRating = 58; why.push("rating ≥ 58"); }

  if (/\b(block|blocker|defen)/i.test(q) && filters.position === "MB") why.push("prioritising blockers");
  if (/\bserv|ace\b/i.test(q)) { filters.sort = "rating"; }

  // free-text name/club fallback: strip recognised keywords, keep proper nouns
  const residual = q.replace(/\b(outside|opposite|middle|setter|libero|defensive|oh|opp|mb|ds|elite|world|class|best|star|strong|top|excellent|solid|good|reliable|player|players|find|me|a|an|the|in|with|high|great)\b/gi, "").trim();
  if (residual.length >= 3 && !lg) { filters.q = residual; why.push(`matching "${residual}"`); }

  if (why.length === 0) { filters.q = q.trim(); why.push(`matching "${q.trim()}"`); }
  return { filters, explanation: why };
}
