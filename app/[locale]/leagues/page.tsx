import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getLeagues, getClubsByLeague, getRankings } from "@/lib/data";
import { Flag } from "@/components/ui/Flag";
import { ArrowUpRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Leagues — VolleyRatings",
  description: "Volleyball leagues covered by VolleyRatings, with club counts and strength coefficients used for cross-league comparison.",
};

export default async function LeaguesPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("leagues");
  const leagues = await getLeagues();
  const enriched = await Promise.all(leagues.map(async (l) => ({
    league: l,
    clubs: (await getClubsByLeague(l.slug)).length,
    top: (await getRankings({ league: l.slug, limit: 1 }))[0] ?? null,
  })));

  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <header className="mb-6">
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("subtitle")}</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {enriched.map(({ league: l, clubs, top }) => (
          <Link key={l.slug} href={`/leagues/${l.slug}`} className="card card-hover group rounded-2xl p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <Flag country={l.country} className="!h-7 !w-10" />
                <div>
                  <div className="font-display font-bold group-hover:text-volt">{l.name}</div>
                  <div className="text-sm capitalize text-muted">{l.gender} · {t("tier", { n: l.tier })}</div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-volt" />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm">
              <span className="text-muted">{t("clubs", { n: clubs })}</span>
              <span className="text-muted">{t("strength")}: <span className="font-semibold text-fg tabular-nums">{l.strengthCoefficient.toFixed(2)}</span></span>
            </div>
            {top && <div className="mt-2 text-sm text-muted">{t("topRated")}: <span className="font-medium text-fg">{top.name}</span></div>}
          </Link>
        ))}
      </div>
    </div>
  );
}
