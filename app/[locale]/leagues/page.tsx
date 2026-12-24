export const revalidate = 0;
import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { getLeagues, getClubsByLeague, getRankings } from "@/lib/data";
import { LeaguesClient, type LeagueView } from "@/components/leagues/LeaguesClient";
import { Globe2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Leagues — VolleyRatings",
  description: "Volleyball leagues covered by VolleyRatings, with club counts and strength coefficients used for cross-league comparison.",
};

export default async function LeaguesPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("leagues");
  const leagues = await getLeagues();
  const view: LeagueView[] = await Promise.all(leagues.map(async (l) => ({
    slug: l.slug, name: l.name, country: l.country, gender: l.gender, tier: l.tier,
    clubs: (await getClubsByLeague(l.slug)).length,
    topName: (await getRankings({ league: l.slug, limit: 1 }))[0]?.name ?? null,
  })));

  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <header className="mb-6">
        <span className="chip text-volt"><Globe2 className="h-3.5 w-3.5" /> Leagues</span>
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t("subtitle")}</p>
      </header>
      <LeaguesClient leagues={view} />
    </div>
  );
}
