export const revalidate = 0;
import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { getPlayers, getLeagues } from "@/lib/data";
import type { Position } from "@/lib/data/types";
import { Filters } from "@/components/browse/Filters";
import { PageNav } from "@/components/browse/PageNav";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { SearchX, Users2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Player Database — VolleyRatings",
  description: "Browse opponent-adjusted ratings for volleyball players across leagues. Filter by position, league and rating.",
};

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function PlayersPage({
  params, searchParams,
}: { params: { locale: string }; searchParams: SP }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("browse");

  const page = Math.max(1, parseInt(one(searchParams.page) ?? "1", 10) || 1);
  const [{ rows, total, pageSize }, leagues] = await Promise.all([
    getPlayers({
      q: one(searchParams.q),
      position: one(searchParams.position) as Position | undefined,
      gender: one(searchParams.gender),
      country: one(searchParams.country),
      league: one(searchParams.league),
      season: one(searchParams.season),
      minRating: one(searchParams.minRating) ? Number(one(searchParams.minRating)) : undefined,
      sort: (one(searchParams.sort) as any) ?? "rating",
      page,
      pageSize: 24,
    }),
    getLeagues(),
  ]);

  return (
    <div className="mx-auto max-w-wide px-4 py-10 sm:px-6">
      <header className="mb-6">
        <span className="chip text-volt"><Users2 className="h-3.5 w-3.5" /> Player database</span>
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t("subtitle", { total })}</p>
      </header>

      <div className="sticky top-16 z-10 -mx-4 mb-6 border-y border-line bg-bg/85 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <Filters leagues={leagues} />
      </div>

      {rows.length === 0 ? (
        <div className="card-elevated flex flex-col items-center gap-3 rounded-2xl px-6 py-16 text-center">
          <SearchX className="h-8 w-8 text-muted" />
          <p className="font-medium">{t("emptyTitle")}</p>
          <p className="text-sm text-muted">{t("emptyBody")}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rows.map((p) => <PlayerCard key={p.slug} player={p} />)}
          </div>
          <div className="mt-10">
            <PageNav page={page} pageSize={pageSize} total={total} />
          </div>
        </>
      )}
    </div>
  );
}
