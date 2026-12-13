import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Club, League, Player, PlayerFilters, Paged, Position, SeasonStats } from "./types";

// Read the committed seed snapshot from disk (cached at module load) so pages
// render fully before Supabase is configured. next.config traces these files
// into the serverless build. Swapped for live queries once keys are set.
const seedDir = join(process.cwd(), "data", "seed");
const readSeed = (f: string) => JSON.parse(readFileSync(join(seedDir, `${f}.json`), "utf8")) as any[];
const leaguesRaw = readSeed("leagues");
const clubsRaw = readSeed("clubs");
const playersRaw = readSeed("players");
const seasonsRaw = readSeed("player_seasons");
const ratingsRaw = readSeed("ratings");

type RawSeason = {
  player_slug: string; league_slug: string; club_slug: string; season: string;
  attempts: number; kills: number; attack_errors: number; blocks: number;
  digs: number; aces: number; serve_errors: number; receptions: number;
};
type RawRating = {
  player_slug: string; season: string; rating: number; rating_low: number;
  rating_high: number; percentile: number; potential: number | null;
};

const leagues = new Map<string, League>(
  leaguesRaw.map((l) => [l.slug, {
    slug: l.slug, name: l.name, country: l.country, gender: l.gender ?? "women",
    tier: l.tier ?? 1, strengthCoefficient: l.strength_coefficient ?? 1,
  }])
);
const clubs = new Map<string, Club>(
  clubsRaw.map((c) => [c.slug, {
    slug: c.slug, name: c.name, country: c.country, leagueSlug: c.league_slug, logoUrl: c.logo_url ?? null,
  }])
);
const seasons = new Map<string, RawSeason>((seasonsRaw as RawSeason[]).map((s) => [s.player_slug, s]));
const ratings = new Map<string, RawRating>((ratingsRaw as RawRating[]).map((r) => [r.player_slug, r]));

function buildStats(s: RawSeason): SeasonStats {
  const att = s.attempts || 0;
  return {
    season: s.season, attempts: att, kills: s.kills, attackErrors: s.attack_errors,
    blocks: s.blocks, digs: s.digs, aces: s.aces, serveErrors: s.serve_errors, receptions: s.receptions,
    killPct: att ? +(((s.kills - s.attack_errors) / att)).toFixed(3) : 0,
    killRate: att ? +((s.kills / att)).toFixed(3) : 0,
  };
}

const ALL: Player[] = playersRaw.map((p) => {
  const club = clubs.get(p.club_slug);
  const league = club ? leagues.get(club.leagueSlug) : undefined;
  const s = seasons.get(p.slug);
  const r = ratings.get(p.slug);
  return {
    slug: p.slug, name: p.full_name, position: (p.position ?? "OH") as Position, nationality: p.nationality ?? null,
    club: club ? { slug: club.slug, name: club.name, country: club.country, logoUrl: club.logoUrl }
               : { slug: "", name: "Free agent", country: "", logoUrl: null },
    league: league ? { slug: league.slug, name: league.name, country: league.country, gender: league.gender }
                   : { slug: "", name: "", country: "", gender: "women" as const },
    season: s?.season ?? "2024",
    rating: r?.rating ?? null, ratingLow: r?.rating_low ?? null, ratingHigh: r?.rating_high ?? null,
    percentile: r?.percentile ?? null, potential: r?.potential ?? null,
    stats: buildStats(s ?? { player_slug: p.slug, league_slug: "", club_slug: p.club_slug, season: "2024",
      attempts: 0, kills: 0, attack_errors: 0, blocks: 0, digs: 0, aces: 0, serve_errors: 0, receptions: 0 }),
  };
});

const RATED = ALL.filter((p) => p.rating != null);

export const seedStore = {
  leagues: () => [...leagues.values()],
  league: (slug: string) => leagues.get(slug) ?? null,
  clubsByLeague: (slug: string) => [...clubs.values()].filter((c) => c.leagueSlug === slug),
  club: (slug: string) => clubs.get(slug) ?? null,
  searchClubs: (q: string, n = 10) => {
    const s = q.toLowerCase();
    return [...clubs.values()].filter((c) => c.name.toLowerCase().includes(s)).slice(0, n);
  },
  player: (slug: string) => ALL.find((p) => p.slug === slug) ?? null,
  playersByClub: (slug: string) => RATED.filter((p) => p.club.slug === slug).sort((a, b) => (b.rating! - a.rating!)),
  allRatedSlugs: () => [...RATED].sort((a, b) => (b.rating! - a.rating!)).map((p) => p.slug),

  query(f: PlayerFilters): Paged<Player> {
    let rows = RATED;
    if (f.q) {
      const q = f.q.toLowerCase();
      rows = rows.filter((p) => p.name.toLowerCase().includes(q) || p.club.name.toLowerCase().includes(q));
    }
    if (f.position) rows = rows.filter((p) => p.position === f.position);
    if (f.league) rows = rows.filter((p) => p.league.slug === f.league);
    if (f.club) rows = rows.filter((p) => p.club.slug === f.club);
    if (f.minRating != null) rows = rows.filter((p) => (p.rating ?? 0) >= f.minRating!);
    const sort = f.sort ?? "rating";
    rows = [...rows].sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name) :
      sort === "kills" ? b.stats.kills - a.stats.kills :
      sort === "percentile" ? (b.percentile ?? 0) - (a.percentile ?? 0) :
      (b.rating ?? 0) - (a.rating ?? 0));
    const page = f.page ?? 1, pageSize = f.pageSize ?? 24;
    return { rows: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length, page, pageSize };
  },

  // position-cohort percentiles for a player's stat bars
  cohort(position: Position) {
    return RATED.filter((p) => p.position === position);
  },

  byLeague(leagueSlug: string) {
    return RATED.filter((p) => p.league.slug === leagueSlug);
  },

  /** Per-metric percentile of a player within its position cohort (for radar + bars). */
  profile(slug: string) {
    const me = ALL.find((p) => p.slug === slug);
    if (!me) return null;
    const cohort = RATED.filter((p) => p.position === me.position);
    const pctile = (get: (p: Player) => number) => {
      const v = get(me);
      const below = cohort.filter((p) => get(p) <= v).length;
      return cohort.length ? Math.round((below / cohort.length) * 100) : 0;
    };
    const metrics: { key: string; metric: string; get: (p: Player) => number }[] = [
      { key: "attack", metric: "Attack", get: (p) => p.stats.killPct },
      { key: "power", metric: "Power", get: (p) => p.stats.kills },
      { key: "block", metric: "Block", get: (p) => p.stats.blocks },
      { key: "dig", metric: "Dig", get: (p) => p.stats.digs },
      { key: "serve", metric: "Serve", get: (p) => p.stats.aces },
      { key: "receive", metric: "Receive", get: (p) => p.stats.receptions },
    ];
    return {
      cohortSize: cohort.length,
      radar: metrics.map((m) => ({ metric: m.metric, value: pctile(m.get) })),
    };
  },

  similar(slug: string, n = 6): Player[] {
    const me = ALL.find((p) => p.slug === slug);
    if (!me || me.rating == null) return [];
    return RATED
      .filter((p) => p.slug !== slug && p.position === me.position)
      .map((p) => ({ p, d: Math.abs((p.rating ?? 0) - me.rating!) + Math.abs(p.stats.killPct - me.stats.killPct) * 40 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, n)
      .map((x) => x.p);
  },
};
