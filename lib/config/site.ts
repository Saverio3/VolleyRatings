/**
 * Site-wide settings — brand, copy, nav, links. Change the product identity here
 * and the whole app follows. This is the single source of truth for branding.
 */
export const site = {
  name: "VolleyRatings",
  short: "VR",
  tagline: "The scouting intelligence volleyball has been missing.",
  description:
    "VolleyRatings turns raw box scores into comparable, league-adjusted player ratings for women's and men's volleyball — so agents, clubs and fans can find, compare and value players across every league.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://volleyratings.com").replace(/\/$/, ""),
  contactEmail: process.env.CONTACT_EMAIL || "hello@volleyratings.com",
  /** Private inbox that receives contact-form messages and data-correction reports. */
  contactInbox: process.env.CONTACT_INBOX || process.env.CONTACT_EMAIL || "hello@volleyratings.com",
  replyWindow: "1–3 business days",
  social: {
    x: "https://x.com/volleyratings",
    instagram: "https://instagram.com/volleyratings",
    linkedin: "https://www.linkedin.com/company/volleyratings",
  },
  /** Primary top-nav (marketing). Labels are i18n keys resolved in the header. */
  nav: [
    { key: "players", href: "/players" },
    { key: "rankings", href: "/rankings" },
    { key: "leagues", href: "/leagues" },
    { key: "forClubs", href: "/for-clubs" },
    { key: "forAgents", href: "/for-agents" },
    { key: "pricing", href: "/pricing" },
  ],
  footer: {
    product: [
      { key: "players", href: "/players" },
      { key: "prospects", href: "/prospects" },
      { key: "rankings", href: "/rankings" },
      { key: "leagues", href: "/leagues" },
      { key: "compare", href: "/compare" },
      { key: "pricing", href: "/pricing" },
    ],
    useCases: [
      { key: "forClubs", href: "/for-clubs" },
      { key: "forAgents", href: "/for-agents" },
      { key: "forFans", href: "/for-fans" },
      { key: "forAthletes", href: "/for-athletes" },
    ],
    company: [
      { key: "howItWorks", href: "/how-it-works" },
      { key: "about", href: "/about" },
      { key: "brand", href: "/brand" },
      { key: "contact", href: "/contact" },
    ],
    legal: [
      { key: "privacy", href: "/legal/privacy" },
      { key: "terms", href: "/legal/terms" },
      { key: "gdpr", href: "/legal/gdpr" },
      { key: "cookies", href: "/legal/cookies" },
    ],
  },
} as const;

export type NavItem = { key: string; href: string };
