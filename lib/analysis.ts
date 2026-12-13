import "server-only";
import { seedStore } from "@/lib/data/seed";
import type { Player, Position } from "@/lib/data/types";

const ANALYSED: Position[] = ["OH", "OPP", "MB", "S", "L"];
const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export type PositionGap = {
  position: Position;
  clubAvg: number | null;
  benchmark: number; // league median for the position
  gap: number | null; // clubAvg - benchmark; null when no cover
  depth: number; // how many players the club has there
  status: "strong" | "ok" | "weak" | "gap";
  targets: Player[]; // suggested signings, league-first
};

export type SquadGap = {
  club: { slug: string; name: string; country: string } | null;
  league: { slug: string; name: string } | null;
  squadAvg: number | null;
  leagueAvg: number;
  positions: PositionGap[];
};

/** Compare a club's per-position strength to its league benchmark and suggest targets. */
export async function getSquadGap(clubSlug: string): Promise<SquadGap> {
  const club = seedStore.club(clubSlug);
  if (!club) return { club: null, league: null, squadAvg: null, leagueAvg: 0, positions: [] };
  const league = seedStore.league(club.leagueSlug);
  const roster = seedStore.playersByClub(clubSlug);
  const leaguePool = seedStore.byLeague(club.leagueSlug);

  const positions: PositionGap[] = ANALYSED.map((pos) => {
    const mine = roster.filter((p) => p.position === pos);
    const clubAvg = mine.length ? Math.round(mine.reduce((s, p) => s + (p.rating ?? 0), 0) / mine.length) : null;
    const benchmark = Math.round(median(leaguePool.filter((p) => p.position === pos).map((p) => p.rating ?? 0)));
    const gap = clubAvg == null ? null : clubAvg - benchmark;
    const minDepth = pos === "OH" || pos === "MB" ? 2 : 1;

    let status: PositionGap["status"];
    if (mine.length < minDepth) status = "gap";
    else if (gap != null && gap >= 4) status = "strong";
    else if (gap != null && gap >= -2) status = "ok";
    else status = "weak";

    // targets: league players at this position, above the club's current level, not already here
    const owned = new Set(mine.map((p) => p.slug));
    const bar = clubAvg ?? benchmark;
    const targets = leaguePool
      .filter((p) => p.position === pos && !owned.has(p.slug) && (p.rating ?? 0) > bar)
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
      .slice(0, 4);

    return { position: pos, clubAvg, benchmark, gap, depth: mine.length, status, targets };
  });

  const ratedRoster = roster.filter((p) => p.rating != null);
  const squadAvg = ratedRoster.length ? Math.round(ratedRoster.reduce((s, p) => s + (p.rating ?? 0), 0) / ratedRoster.length) : null;
  const leagueAvg = Math.round(leaguePool.reduce((s, p) => s + (p.rating ?? 0), 0) / (leaguePool.length || 1));

  return {
    club: { slug: club.slug, name: club.name, country: club.country },
    league: league ? { slug: league.slug, name: league.name } : null,
    squadAvg, leagueAvg, positions,
  };
}
