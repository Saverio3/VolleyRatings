import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Club, League, Player, PlayerFilters, Paged, Position, SeasonStats } from "./types";
import { seedStore } from "./seed";

export type { Player, League, Club, PlayerFilters, Paged, Position } from "./types";

const USE_DB = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

let _db: ReturnType<typeof createClient> | null = null;
function db() {
  if (!_db) _db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  return _db;
}

/** True when pages are served from the live database rather than the seed snapshot. */
export const liveDb = USE_DB;

function rowToPlayer(r: any): Player {
  const att = r.attempts || 0;
  const stats: SeasonStats = {
    season: r.season ?? "2024", attempts: att, kills: r.kills ?? 0, attackErrors: r.attack_errors ?? 0,
    blocks: r.blocks ?? 0, digs: r.digs ?? 0, aces: r.aces ?? 0, serveErrors: r.serve_errors ?? 0,
    receptions: r.receptions ?? 0,
    killPct: att ? +(((r.kills - r.attack_errors) / att)).toFixed(3) : 0,
    killRate: att ? +((r.kills / att)).toFixed(3) : 0,
  };
  return {
    slug: r.player_slug, name: r.name, position: (r.position ?? "OH") as Position, nationality: r.nationality ?? null,
    club: { slug: r.club_slug ?? "", name: r.club_name ?? "Free agent", country: r.club_country ?? "", logoUrl: r.club_logo ?? null },
    league: { slug: r.league_slug ?? "", name: r.league_name ?? "", country: r.league_country ?? "", gender: r.league_gender ?? "women" },
    season: r.season ?? "2024",
    rating: r.rating ?? null, ratingLow: r.rating_low ?? null, ratingHigh: r.rating_high ?? null,
    percentile: r.percentile ?? null, potential: r.potential ?? null, tier: r.role ?? null, stats,
  };
}

// ─── Public API — live DB with seed fallback on any error ──────────────

export async function getPlayers(f: PlayerFilters): Promise<Paged<Player>> {
  if (USE_DB) {
    try {
      const page = f.page ?? 1, pageSize = f.pageSize ?? 24;
      // season-specific browsing uses the per-season view; otherwise latest-season catalog
      const view = f.season ? "player_season_catalog" : "player_catalog";
      let q = db().from(view).select("*", { count: "exact" }).not("rating", "is", null);
      if (f.season) q = q.eq("season", f.season);
      if (f.q) q = q.or(`name.ilike.%${f.q}%,club_name.ilike.%${f.q}%`);
      if (f.position) q = q.eq("position", f.position);
      if (f.gender) q = q.eq("league_gender", f.gender);
      if (f.country) q = q.eq("league_country", f.country);
      if (f.league) q = q.eq("league_slug", f.league);
      if (f.club) q = q.eq("club_slug", f.club);
      if (f.minRating != null) q = q.gte("rating", f.minRating);
      const col = f.sort === "name" ? "name" : f.sort === "kills" ? "kills" : f.sort === "percentile" ? "percentile" : "rating";
      q = q.order(col, { ascending: f.sort === "name" }).range((page - 1) * pageSize, page * pageSize - 1);
      const { data, count, error } = (await q) as { data: any[] | null; count: number | null; error: any };
      if (error) throw error;
      return { rows: (data ?? []).map(rowToPlayer), total: count ?? 0, page, pageSize };
    } catch (e) { console.error("getPlayers live→seed:", e); }
  }
  return seedStore.query(f);
}

export async function getPlayer(slug: string): Promise<Player | null> {
  if (USE_DB) {
    try {
      const { data, error } = (await db().from("player_catalog").select("*").eq("player_slug", slug).maybeSingle()) as { data: any; error: any };
      if (error) throw error;
      return data ? rowToPlayer(data) : null;
    } catch (e) { console.error("getPlayer live→seed:", e); }
  }
  return seedStore.player(slug);
}

export type PlayerVitals = {
  dob: string | null; heightCm: number | null; weightKg: number | null;
  reachCm: number | null; spikeReachCm: number | null; blockReachCm: number | null;
  dominantHand: string | null; birthplace: string | null; nationality: string | null;
};
/** Physical profile from the players table (many fields may be null → shown as N/A). */
export async function getPlayerVitals(slug: string): Promise<PlayerVitals> {
  const empty: PlayerVitals = { dob: null, heightCm: null, weightKg: null, reachCm: null, spikeReachCm: null, blockReachCm: null, dominantHand: null, birthplace: null, nationality: null };
  if (!USE_DB) return empty;
  try {
    const { data } = (await db().from("players").select("dob,height_cm,weight_kg,reach_cm,spike_reach_cm,block_reach_cm,dominant_hand,birthplace,nationality").eq("slug", slug).maybeSingle()) as { data: any };
    if (!data) return empty;
    return {
      dob: data.dob ?? null, heightCm: data.height_cm ?? null, weightKg: data.weight_kg ?? null,
      reachCm: data.reach_cm ?? null, spikeReachCm: data.spike_reach_cm ?? null, blockReachCm: data.block_reach_cm ?? null,
      dominantHand: data.dominant_hand ?? null, birthplace: data.birthplace ?? null, nationality: data.nationality ?? null,
    };
  } catch (e) { console.error("getPlayerVitals:", e); return empty; }
}

export type PlayerSeasonFull = {
  season: string; rating: number | null; ratingLow: number | null; ratingHigh: number | null;
  matches: number; sets: number; kills: number; attackErrors: number; attempts: number;
  blocks: number; aces: number; serveErrors: number; receptions: number;
  hitPct: number | null; receptionExc: number | null; digs: number | null; points: number;
  raw: Record<string, any> | null; club: { slug: string; name: string } | null;
  league: { slug: string; name: string } | null;
};

/** All seasons for a player with the full stat breakdown — powers the season selector + per-set panel. */
export async function getPlayerSeasons(slug: string): Promise<PlayerSeasonFull[]> {
  if (!USE_DB) return [];
  try {
    const { data: pl } = (await db().from("players").select("id").eq("slug", slug).maybeSingle()) as { data: any };
    if (!pl) return [];
    const { data: ps } = (await db().from("player_seasons")
      .select("season,matches,sets_played,kills,attack_errors,attempts,blocks,aces,serve_errors,receptions,hit_pct,reception_exc,digs,points,raw,club_id,league_id,rating,rating_low,rating_high")
      .eq("player_id", pl.id).order("season", { ascending: false })) as { data: any[] };
    const cids = [...new Set((ps ?? []).map((x) => x.club_id).filter(Boolean))];
    const cmap = new Map<string, any>();
    if (cids.length) {
      const { data: cs } = (await db().from("clubs").select("id,slug,name").in("id", cids)) as { data: any[] };
      (cs ?? []).forEach((c) => cmap.set(c.id, c));
    }
    const lids = [...new Set((ps ?? []).map((x) => x.league_id).filter(Boolean))];
    const lmap = new Map<string, any>();
    if (lids.length) {
      const { data: ls } = (await db().from("leagues").select("id,slug,name").in("id", lids)) as { data: any[] };
      (ls ?? []).forEach((l) => lmap.set(l.id, l));
    }
    return (ps ?? []).map((x) => {
      // Per-season rating lives on player_seasons (source of truth; covers CEV cups).
      const rating = x.rating ?? null;
      const ratingLow = x.rating_low ?? null;
      const ratingHigh = x.rating_high ?? null;
      const c: any = x.club_id ? cmap.get(x.club_id) : null;
      const l: any = x.league_id ? lmap.get(x.league_id) : null;
      return {
        season: x.season, rating, ratingLow, ratingHigh,
        matches: x.matches ?? 0, sets: x.sets_played ?? 0, kills: x.kills ?? 0, attackErrors: x.attack_errors ?? 0,
        attempts: x.attempts ?? 0, blocks: x.blocks ?? 0, aces: x.aces ?? 0, serveErrors: x.serve_errors ?? 0,
        receptions: x.receptions ?? 0, hitPct: x.hit_pct ?? null, receptionExc: x.reception_exc ?? null,
        digs: x.digs ?? null, points: Number(x.points ?? 0), raw: x.raw ?? null,
        club: c ? { slug: c.slug, name: c.name } : null,
        league: l ? { slug: l.slug, name: l.name } : null,
      };
    });
  } catch (e) { console.error("getPlayerSeasons:", e); return []; }
}

/** Radar of cohort percentiles (0–100) computed live from the player's league-season. */
export async function getRadar(slug: string): Promise<{ data: { metric: string; value: number }[]; cohortSize: number }> {
  if (!USE_DB) { const p = seedStore.profile(slug); return { data: p?.radar ?? [], cohortSize: p?.cohortSize ?? 0 }; }
  try {
    const { data: pl } = (await db().from("players").select("id").eq("slug", slug).maybeSingle()) as { data: any };
    if (!pl) return { data: [], cohortSize: 0 };
    const cols = "player_id,league_id,season,sets_played,kills,attack_errors,attempts,blocks,aces,hit_pct,reception_exc,digs";
    const { data: meRows } = (await db().from("player_seasons").select(cols).eq("player_id", pl.id).gte("sets_played", 10).order("season", { ascending: false }).limit(1)) as { data: any[] };
    const me: any = meRows?.[0]; if (!me) return { data: [], cohortSize: 0 };
    const { data: co } = (await db().from("player_seasons").select(cols).eq("league_id", me.league_id).eq("season", me.season)) as { data: any[] };
    const cohort = (co ?? []).filter((x) => (x.sets_played || 0) >= 10);
    const N = cohort.length || 1;
    const per = (x: any, f: string) => (Number(x[f]) || 0) / (x.sets_played || 1);
    const hit = (x: any) => x.hit_pct ?? (x.attempts ? (x.kills - x.attack_errors) / x.attempts : null);
    const pctile = (val: number | null, get: (x: any) => number | null) =>
      val == null ? null : Math.round(cohort.filter((x) => { const v = get(x); return v != null && v <= val; }).length / N * 100);
    const axes: { metric: string; val: number | null; get: (x: any) => number | null }[] = [
      { metric: "Attack", val: hit(me), get: hit },
      { metric: "Power", val: per(me, "kills"), get: (x) => per(x, "kills") },
      { metric: "Block", val: per(me, "blocks"), get: (x) => per(x, "blocks") },
      { metric: "Serve", val: per(me, "aces"), get: (x) => per(x, "aces") },
      { metric: "Receive", val: me.reception_exc, get: (x) => x.reception_exc },
    ];
    if (me.digs != null) axes.push({ metric: "Dig", val: per(me, "digs"), get: (x) => per(x, "digs") });
    return { data: axes.map((a) => ({ metric: a.metric, value: pctile(a.val, a.get) ?? 0 })), cohortSize: N };
  } catch (e) { console.error("getRadar:", e); return { data: [], cohortSize: 0 }; }
}

export async function getProfile(slug: string) {
  return seedStore.profile(slug);
}

export async function getSimilar(slug: string, n = 6): Promise<Player[]> {
  if (USE_DB) {
    try {
      const { data: me } = (await db().from("player_catalog").select("*").eq("player_slug", slug).maybeSingle()) as { data: any };
      if (me && me.rating != null) {
        let q = db().from("player_catalog").select("*")
          .eq("position", me.position).neq("player_slug", slug).not("rating", "is", null)
          .gte("rating", me.rating - 10).lte("rating", me.rating + 10);
        if (me.league_gender) q = q.eq("league_gender", me.league_gender);
        const { data } = (await q.limit(80)) as { data: any[] | null };
        const rows = (data ?? [])
          .map(rowToPlayer)
          .sort((a, b) => Math.abs((a.rating ?? 0) - me.rating) - Math.abs((b.rating ?? 0) - me.rating))
          .slice(0, n);
        if (rows.length) return rows;
      }
    } catch (e) { console.error("getSimilar live→seed:", e); }
  }
  return seedStore.similar(slug, n);
}

// ─── Scout workbench (Find-a-Player) ──────────────────────────────────
export type ScoutFilters = {
  q?: string; positions?: string[]; gender?: string; country?: string; leagues?: string[];
  ratingMin?: number; ratingMax?: number; ageMin?: number; ageMax?: number;
  heightMin?: number; heightMax?: number; outlookMin?: number;
  killsPerSetMin?: number; blocksPerSetMin?: number; acesPerSetMin?: number;
  digsPerSetMin?: number; hitPctMin?: number; receptionMin?: number;
  sort?: string; page?: number; pageSize?: number;
};
export type ScoutPlayer = {
  slug: string; name: string; position: string; nationality: string | null;
  club: { slug: string; name: string; logoUrl: string | null };
  league: { slug: string; name: string; gender: string };
  age: number | null; heightCm: number | null; rating: number | null;
  ratingLow: number | null; ratingHigh: number | null; percentile: number | null;
  killsPerSet: number | null; blocksPerSet: number | null; acesPerSet: number | null;
  digsPerSet: number | null; hitPct: number | null; receptionExc: number | null;
  proOutlook: number | null; tier: string | null;
};
function scoutRow(r: any): ScoutPlayer {
  return {
    slug: r.player_slug, name: r.name, position: r.position ?? "OH", nationality: r.nationality ?? null,
    club: { slug: r.club_slug ?? "", name: r.club_name ?? "Free agent", logoUrl: r.club_logo ?? null },
    league: { slug: r.league_slug ?? "", name: r.league_name ?? "", gender: r.league_gender ?? "women" },
    age: r.age ?? null, heightCm: r.height_cm ?? null,
    rating: r.rating ?? null, ratingLow: r.rating_low ?? null, ratingHigh: r.rating_high ?? null,
    percentile: r.percentile ?? null,
    killsPerSet: r.kills_per_set ?? null, blocksPerSet: r.blocks_per_set ?? null,
    acesPerSet: r.aces_per_set ?? null, digsPerSet: r.digs_per_set ?? null,
    hitPct: r.hit_pct_eff ?? null, receptionExc: r.reception_exc ?? null,
    proOutlook: r.pro_outlook ?? null, tier: r.prospect_tier ?? r.role ?? null,
  };
}
const SCOUT_SORT: Record<string, string> = {
  rating: "rating", potential: "pro_outlook", age: "age", height: "height_cm",
  kills: "kills_per_set", blocks: "blocks_per_set", aces: "aces_per_set", digs: "digs_per_set",
};
function applyScoutFilters(qb: any, f: ScoutFilters) {
  let q = qb.not("rating", "is", null);
  if (f.q) q = q.or(`name.ilike.%${f.q}%,club_name.ilike.%${f.q}%`);
  if (f.positions?.length) q = q.in("position", f.positions);
  if (f.gender) q = q.eq("league_gender", f.gender);
  if (f.country) q = q.eq("league_country", f.country);
  if (f.leagues?.length) q = q.in("league_slug", f.leagues);
  if (f.ratingMin != null) q = q.gte("rating", f.ratingMin);
  if (f.ratingMax != null) q = q.lte("rating", f.ratingMax);
  if (f.ageMin != null) q = q.gte("age", f.ageMin);
  if (f.ageMax != null) q = q.lte("age", f.ageMax);
  if (f.heightMin != null) q = q.gte("height_cm", f.heightMin);
  if (f.heightMax != null) q = q.lte("height_cm", f.heightMax);
  if (f.outlookMin != null) q = q.gte("pro_outlook", f.outlookMin);
  if (f.killsPerSetMin != null) q = q.gte("kills_per_set", f.killsPerSetMin);
  if (f.blocksPerSetMin != null) q = q.gte("blocks_per_set", f.blocksPerSetMin);
  if (f.acesPerSetMin != null) q = q.gte("aces_per_set", f.acesPerSetMin);
  if (f.digsPerSetMin != null) q = q.gte("digs_per_set", f.digsPerSetMin);
  if (f.hitPctMin != null) q = q.gte("hit_pct_eff", f.hitPctMin);
  if (f.receptionMin != null) q = q.gte("reception_exc", f.receptionMin);
  return q;
}
export async function getScoutResults(f: ScoutFilters): Promise<Paged<ScoutPlayer>> {
  const page = f.page ?? 1, pageSize = f.pageSize ?? 25;
  if (!USE_DB) return { rows: [], total: 0, page, pageSize };
  try {
    let q = applyScoutFilters(db().from("scout_catalog").select("*", { count: "exact" }), f);
    const col = SCOUT_SORT[f.sort ?? "rating"] ?? "rating";
    const asc = f.sort === "age"; // youngest-first is the useful default for age
    q = q.order(col, { ascending: asc, nullsFirst: false }).range((page - 1) * pageSize, page * pageSize - 1);
    const { data, count, error } = (await q) as { data: any[] | null; count: number | null; error: any };
    if (error) throw error;
    return { rows: (data ?? []).map(scoutRow), total: count ?? 0, page, pageSize };
  } catch (e) { console.error("getScoutResults:", e); return { rows: [], total: 0, page, pageSize }; }
}
export async function getScoutScatter(f: ScoutFilters, limit = 600): Promise<{ slug: string; name: string; position: string; age: number | null; heightCm: number | null; rating: number | null; proOutlook: number | null }[]> {
  if (!USE_DB) return [];
  try {
    let q = applyScoutFilters(db().from("scout_catalog").select("player_slug,name,position,age,height_cm,rating,pro_outlook"), f);
    const { data, error } = (await q.order("rating", { ascending: false, nullsFirst: false }).limit(limit)) as { data: any[] | null; error: any };
    if (error) throw error;
    return (data ?? []).map((r) => ({ slug: r.player_slug, name: r.name, position: r.position ?? "OH", age: r.age ?? null, heightCm: r.height_cm ?? null, rating: r.rating ?? null, proOutlook: r.pro_outlook ?? null }));
  } catch (e) { console.error("getScoutScatter:", e); return []; }
}

function leagueRow(r: any): League {
  return { slug: r.slug, name: r.name, country: r.country, gender: r.gender ?? "women", tier: r.tier ?? 1, strengthCoefficient: Number(r.strength_coefficient ?? 1) };
}
function clubRow(r: any): Club {
  return { slug: r.slug, name: r.name, country: r.country, leagueSlug: r.leagues?.slug ?? r.league?.slug ?? "", logoUrl: r.logo_url ?? null };
}
export async function getLeagues(): Promise<League[]> {
  if (USE_DB) { try {
    const { data, error } = await db().from("leagues").select("*").order("tier");
    if (error) throw error;
    if (data?.length) return data.map(leagueRow);
  } catch (e) { console.error("getLeagues live→seed:", e); } }
  return seedStore.leagues();
}
export async function getLeague(slug: string): Promise<League | null> {
  if (USE_DB) { try {
    const { data, error } = await db().from("leagues").select("*").eq("slug", slug).maybeSingle();
    if (error) throw error;
    if (data) return leagueRow(data);
  } catch (e) { console.error("getLeague live→seed:", e); } }
  return seedStore.league(slug);
}
export async function getClub(slug: string): Promise<Club | null> {
  if (USE_DB) { try {
    const { data, error } = await db().from("clubs").select("*, leagues(slug)").eq("slug", slug).maybeSingle();
    if (error) throw error;
    if (data) return clubRow(data);
  } catch (e) { console.error("getClub live→seed:", e); } }
  return seedStore.club(slug);
}
export async function getClubsByLeague(slug: string): Promise<Club[]> {
  if (USE_DB) { try {
    const { data, error } = await db().from("clubs").select("*, leagues!inner(slug)").eq("leagues.slug", slug).order("name");
    if (error) throw error;
    if (data) return data.map(clubRow);
  } catch (e) { console.error("getClubsByLeague live→seed:", e); } }
  return seedStore.clubsByLeague(slug);
}
export async function searchClubs(q: string): Promise<Club[]> {
  return q.trim().length < 2 ? [] : seedStore.searchClubs(q);
}
/** Resolve a club by its DB uuid (live DB only — the seed snapshot has no ids). */
export async function getClubById(id: string): Promise<{ slug: string; name: string } | null> {
  if (!USE_DB) return null;
  try {
    const { data } = (await db().from("clubs").select("slug,name").eq("id", id).maybeSingle()) as { data: any };
    return data ? { slug: data.slug, name: data.name } : null;
  } catch { return null; }
}
export async function getRoster(clubSlug: string): Promise<Player[]> {
  if (USE_DB) {
    try {
      // the club's most recent season = its current roster
      const { data: sr } = (await db().from("player_season_catalog").select("season").eq("club_slug", clubSlug).order("season", { ascending: false }).limit(1)) as { data: any[] };
      const season = sr?.[0]?.season;
      if (!season) return [];
      const { data, error } = (await db().from("player_season_catalog").select("*").eq("club_slug", clubSlug).eq("season", season).order("rating", { ascending: false, nullsFirst: false })) as { data: any[] | null; error: any };
      if (error) throw error;
      return (data ?? []).map(rowToPlayer);
    } catch (e) { console.error("getRoster live→seed:", e); }
  }
  return seedStore.playersByClub(clubSlug);
}

export async function getRankings(opts: { position?: Position; league?: string; limit?: number }): Promise<Player[]> {
  const { rows } = await getPlayers({ position: opts.position, league: opts.league, sort: "rating", pageSize: opts.limit ?? 100 });
  return rows;
}

/** Static params for SSG — top rated players get prebuilt pages. */
export function topPlayerSlugs(n = 300): string[] {
  return seedStore.allRatedSlugs().slice(0, n);
}

/** Headline counts for the landing hero (rated players, leagues, teams). */
export async function getCounts(): Promise<{ players: number; leagues: number; teams: number }> {
  if (USE_DB) {
    try {
      const [p, l, c] = await Promise.all([
        db().from("player_catalog").select("player_id", { count: "exact", head: true }).not("rating", "is", null),
        db().from("leagues").select("id", { count: "exact", head: true }),
        db().from("clubs").select("id", { count: "exact", head: true }),
      ]);
      return { players: (p as any).count ?? 0, leagues: (l as any).count ?? 0, teams: (c as any).count ?? 0 };
    } catch (e) { console.error("getCounts live→seed:", e); }
  }
  try { const all = seedStore.query({ pageSize: 1 } as any); return { players: all.total ?? 0, leagues: 0, teams: 0 }; }
  catch { return { players: 0, leagues: 0, teams: 0 }; }
}

export type Prospect = {
  slug: string; name: string; position: string; nationality: string | null;
  currentRating: number | null; pPro: number; pTop: number; proOutlook: number;
  tier: string; year: number | null; similar: { id: string; name: string }[];
};
export type ProspectPoint = { position: string; proOutlook: number; pTop: number; tier: string };
/** A representative sample of the whole prospect population — for the outlook scatter. */
export async function getProspectCloud(limit = 800): Promise<ProspectPoint[]> {
  if (!USE_DB) return [];
  try {
    const { data, error } = (await db().from("prospect_catalog").select("position,pro_outlook,p_top,tier").order("player_slug").limit(limit)) as { data: any[] | null; error: any };
    if (error) throw error;
    return (data ?? []).map((r) => ({ position: r.position, proOutlook: r.pro_outlook, pTop: r.p_top, tier: r.tier }));
  } catch (e) { console.error("getProspectCloud:", e); return []; }
}

/** NCAA college→pro prospects, ranked by probability of turning pro. */
export async function getProspects(opts: { limit?: number; position?: string } = {}): Promise<Prospect[]> {
  if (!USE_DB) return [];
  try {
    let q = db().from("prospect_catalog").select("*").order("p_pro", { ascending: false }).limit(opts.limit ?? 60);
    if (opts.position) q = q.eq("position", opts.position);
    const { data, error } = (await q) as { data: any[] | null; error: any };
    if (error) throw error;
    return (data ?? []).map((r: any) => ({
      slug: r.player_slug, name: r.name, position: r.position, nationality: r.nationality ?? null,
      currentRating: r.current_rating, pPro: r.p_pro, pTop: r.p_top, proOutlook: r.pro_outlook,
      tier: r.tier, year: r.last_college_year, similar: Array.isArray(r.similar) ? r.similar : [],
    }));
  } catch (e) { console.error("getProspects:", e); return []; }
}

/** Prospect record for a single player (by slug), or null. */
export async function getProspectBySlug(slug: string): Promise<Prospect | null> {
  if (!USE_DB) return null;
  try {
    const { data, error } = (await db().from("prospect_catalog").select("*").eq("player_slug", slug).maybeSingle()) as { data: any; error: any };
    if (error) throw error;
    if (!data) return null;
    return { slug: data.player_slug, name: data.name, position: data.position, nationality: data.nationality ?? null,
      currentRating: data.current_rating, pPro: data.p_pro, pTop: data.p_top, proOutlook: data.pro_outlook,
      tier: data.tier, year: data.last_college_year, similar: Array.isArray(data.similar) ? data.similar : [] };
  } catch (e) { console.error("getProspectBySlug:", e); return null; }
}
