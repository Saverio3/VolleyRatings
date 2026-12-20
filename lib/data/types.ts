export type Position = "OH" | "OPP" | "MB" | "S" | "L" | "DS";

export type League = {
  slug: string;
  name: string;
  country: string;
  gender: "women" | "men";
  tier: number;
  strengthCoefficient: number;
};

export type Club = {
  slug: string;
  name: string;
  country: string;
  leagueSlug: string;
  logoUrl?: string | null;
};

export type SeasonStats = {
  season: string;
  attempts: number;
  kills: number;
  attackErrors: number;
  blocks: number;
  digs: number;
  aces: number;
  serveErrors: number;
  receptions: number;
  killPct: number; // (kills - errors) / attempts  — hitting efficiency
  killRate: number; // kills / attempts
};

export type Player = {
  slug: string;
  name: string;
  position: Position;
  nationality: string | null;
  club: Pick<Club, "slug" | "name" | "country" | "logoUrl">;
  league: Pick<League, "slug" | "name" | "country" | "gender">;
  season: string;
  rating: number | null;
  ratingLow: number | null;
  ratingHigh: number | null;
  percentile: number | null;
  potential: number | null;
  tier?: string | null;
  stats: SeasonStats;
};

export type PlayerFilters = {
  q?: string;
  position?: Position;
  gender?: string;
  country?: string;
  league?: string;
  season?: string;
  club?: string;
  minRating?: number;
  sort?: "rating" | "name" | "kills" | "percentile";
  page?: number;
  pageSize?: number;
};

export type Paged<T> = { rows: T[]; total: number; page: number; pageSize: number };
