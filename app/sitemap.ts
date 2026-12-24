import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { getLeagues, getClubsByLeague, topPlayerSlugs } from "@/lib/data";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://volleyratings.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const statics = [
    "", "/players", "/rankings", "/leagues", "/compare", "/prospects", "/how-it-works",
    "/students", "/college", "/pro", "/coaches",
    "/pricing", "/about", "/contact",
    "/legal/privacy", "/legal/terms", "/legal/gdpr", "/legal/cookies",
  ];
  const leagues = await getLeagues();
  const clubs = (await Promise.all(leagues.map((l) => getClubsByLeague(l.slug)))).flat();
  const players = topPlayerSlugs(500);

  const url = (locale: string, path: string) =>
    locale === routing.defaultLocale ? `${BASE}${path}` : `${BASE}/${locale}${path}`;

  const rows: MetadataRoute.Sitemap = [];
  for (const locale of routing.locales) {
    for (const s of statics) rows.push({ url: url(locale, s), changeFrequency: "weekly", priority: s === "" ? 1 : 0.8 });
    for (const l of leagues) rows.push({ url: url(locale, `/leagues/${l.slug}`), changeFrequency: "weekly", priority: 0.7 });
  }
  // player + club pages: default locale only (keeps the sitemap lean; hreflang handles the rest)
  for (const s of players) rows.push({ url: url(routing.defaultLocale, `/players/${s}`), changeFrequency: "weekly", priority: 0.6 });
  for (const c of clubs) rows.push({ url: url(routing.defaultLocale, `/clubs/${c.slug}`), changeFrequency: "monthly", priority: 0.5 });
  return rows;
}
