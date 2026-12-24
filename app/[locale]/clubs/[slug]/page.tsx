import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getClub, getLeague, getRoster } from "@/lib/data";
import { Flag } from "@/components/ui/Flag";
import { ClubCrest } from "@/components/ui/ClubCrest";
import { RankRow } from "@/components/cards/RankRow";

export const dynamicParams = true;
export const revalidate = 0;
export function generateStaticParams() { return []; }

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const c = await getClub(params.slug);
  return c ? { title: `${c.name} — Squad & Ratings | VolleyRatings`, description: `Player ratings for ${c.name}.` }
           : { title: "Club — VolleyRatings" };
}

export default async function ClubPage({ params }: { params: { locale: string; slug: string } }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("club");
  const c = await getClub(params.slug);
  if (!c) notFound();
  const [league, roster] = await Promise.all([getLeague(c.leagueSlug), getRoster(c.slug)]);
  const rated = roster.filter((p) => p.rating != null);
  const avg = rated.length ? Math.round(rated.reduce((s, p) => s + (p.rating ?? 0), 0) / rated.length) : null;

  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <nav className="mb-5 text-sm text-muted">
        <Link href="/leagues" className="hover:text-volt">{t("breadcrumb")}</Link>
        {league && <> / <Link href={`/leagues/${league.slug}`} className="hover:text-volt">{league.name}</Link></>}
        {" "}/ <span className="text-fg">{c.name}</span>
      </nav>

      <header className="card-elevated flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <div className="flex items-center gap-4">
          <ClubCrest name={c.name} logoUrl={c.logoUrl} size={64} className="!rounded-2xl" />
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">{c.name}</h1>
            <div className="mt-1 flex items-center gap-2 text-muted">
              <Flag country={c.country} size={16} />
              {league && <Link href={`/leagues/${league.slug}`} className="hover:text-volt">{league.name}</Link>}
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <div className="rounded-xl bg-surface2 px-4 py-3 text-center">
            <div className="text-xs text-muted">{t("squad")}</div>
            <div className="font-display text-2xl font-bold tabular-nums">{roster.length}</div>
          </div>
          <div className="rounded-xl bg-surface2 px-4 py-3 text-center">
            <div className="text-xs text-muted">{t("avgRating")}</div>
            <div className="font-display text-2xl font-bold tabular-nums">{avg ?? "–"}</div>
          </div>
        </div>
      </header>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-xl font-bold">{t("roster")}</h2>
        <div className="card-elevated divide-y divide-line rounded-2xl p-2">
          {roster.length === 0
            ? <p className="px-4 py-10 text-center text-muted">{t("empty")}</p>
            : roster.map((p, i) => <RankRow key={p.slug} player={p} rank={i + 1} />)}
        </div>
      </section>
    </div>
  );
}
