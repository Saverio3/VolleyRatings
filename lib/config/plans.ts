/**
 * Plans, limits and features — the single source of truth for pricing, gating and
 * abuse protection. Change a number here and it flows to the pricing page, the
 * usage checks and the UI. Prices are in GBP; Stripe price IDs come from env.
 */
export type PlanKey = "free" | "pro" | "club";

export interface Plan {
  key: PlanKey;
  name: string;
  priceMonthly: number | null; // GBP/month; null = "contact us"
  priceYearly: number | null; // GBP/year (≈ 2 months free)
  seats: number;
  blurb: string;
  /** Hard limits enforced server-side (see lib/usage.ts). */
  limits: {
    savedPlayers: number; // shortlist size (-1 = unlimited)
    compareSlots: number; // players side-by-side
    pdfExportsPerMonth: number; // -1 = unlimited
    savedSearches: number;
    shadowTeams: number; // -1 = unlimited
    aiSearchesPerDay: number; // natural-language search
  };
  /** Feature flags that light up tools across the app. */
  features: {
    advancedFilters: boolean;
    similarPlayer: boolean;
    trajectory: boolean;
    scoutNotes: boolean;
    shadowTeam: boolean;
    aiSearch: boolean;
    squadGapAnalysis: boolean; // Club flagship
    brandedReports: boolean; // upload own logo on PDFs
    sharedShortlists: boolean; // team collaboration
    api: boolean;
    prioritySupport: boolean;
  };
  /** Marketing bullet list (i18n keys live in each locale's pricing namespace). */
  highlights: string[];
  stripe: { monthly?: string; yearly?: string };
}

const U = -1; // unlimited

export const plans: Plan[] = [
  {
    key: "free",
    name: "Free",
    priceMonthly: 0,
    priceYearly: 0,
    seats: 1,
    blurb: "Every player, rating and ranking — open to all.",
    limits: { savedPlayers: 25, compareSlots: 2, pdfExportsPerMonth: 0, savedSearches: 1, shadowTeams: 0, aiSearchesPerDay: 0 },
    features: {
      advancedFilters: false, similarPlayer: false, trajectory: false, scoutNotes: false,
      shadowTeam: false, aiSearch: false, squadGapAnalysis: false, brandedReports: false,
      sharedShortlists: false, api: false, prioritySupport: false,
    },
    highlights: ["allRatings", "rankingsSearch", "save25", "compare2", "basicAlerts"],
    stripe: {},
  },
  {
    key: "pro",
    name: "Player Pro",
    priceMonthly: 35,
    priceYearly: 350,
    seats: 1,
    blurb: "The full scouting toolkit for agents and analysts.",
    limits: { savedPlayers: U, compareSlots: 5, pdfExportsPerMonth: 10, savedSearches: 25, shadowTeams: 5, aiSearchesPerDay: 25 },
    features: {
      advancedFilters: true, similarPlayer: true, trajectory: true, scoutNotes: true,
      shadowTeam: true, aiSearch: true, squadGapAnalysis: false, brandedReports: false,
      sharedShortlists: false, api: false, prioritySupport: false,
    },
    highlights: ["everythingFree", "advancedFilters", "similarPlayer", "compare5", "trajectory", "shadowTeam", "aiSearch", "scoutNotes", "pdf10", "smartAlerts"],
    stripe: { monthly: process.env.STRIPE_PRICE_PRO_MONTHLY, yearly: process.env.STRIPE_PRICE_PRO_YEARLY },
  },
  {
    key: "club",
    name: "Scout",
    priceMonthly: 179,
    priceYearly: 1790,
    seats: 3,
    blurb: "For clubs & agencies — collaborate, analyse your squad, go unlimited.",
    limits: { savedPlayers: U, compareSlots: 5, pdfExportsPerMonth: U, savedSearches: U, shadowTeams: U, aiSearchesPerDay: U },
    features: {
      advancedFilters: true, similarPlayer: true, trajectory: true, scoutNotes: true,
      shadowTeam: true, aiSearch: true, squadGapAnalysis: true, brandedReports: true,
      sharedShortlists: true, api: true, prioritySupport: true,
    },
    highlights: ["everythingPro", "squadGap", "brandedPdf", "seats3", "sharedShortlists", "unlimitedExports", "apiAccess", "priority"],
    stripe: { monthly: process.env.STRIPE_PRICE_CLUB_MONTHLY, yearly: process.env.STRIPE_PRICE_CLUB_YEARLY },
  },
];

export const TRIAL_DAYS = 7;

export function getPlan(key: PlanKey): Plan {
  return plans.find((p) => p.key === key) ?? plans[0];
}
