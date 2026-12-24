export const revalidate = 0;
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getLeague, getLeagues, getClubsByLeague, getRankings } from "@/lib/data";
import { Flag } from "@/components/ui/Flag";
import { ClubCrest } from "@/components/ui/ClubCrest";
import { RankRow } from "@/components/cards/RankRow";

export const dynamicParams = true;

export async function generateStaticParams() {
  const leagues = await getLeagues();
  return routing.locales.flatMap((locale) => leagues.map((l) => ({ locale, slug: l.slug })));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const l = await getLeague(params.slug);
  return l ? { title: `${l.name} — VolleyRatings`, description: `Player ratings and top performers in ${l.name}.` }
           : { title: "League — VolleyRatings" };
}

export default async function LeaguePage({ params }: { params: { locale: string; slug: string } }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("league");
  const l = await getLeague(params.slug);
  if (!l) notFound();
  const [clubs, top] = await Promise.all([
    getClubsByLeague(l.slug),
    getRankings({ league: l.slug, limit: 25 }),
  ]);

  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <nav className="mb-5 text-sm text-muted"><Link href="/leagues" className="hover:text-volt">{t("breadcrumb")}</Link> / <span className="text-fg">{l.name}</span></nav>

      <header className="card-elevated flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
        <div className="flex items-center gap-4">
          <Flag country={l.country} size={44} />
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">{l.name}</h1>
            <p className="mt-1 capitalize text-muted">{l.gender} · {t("tier", { n: l.tier })} · {t("clubs", { n: clubs.length })}</p>
          </div>
        </div>
        <div className="rounded-xl bg-surface2 px-4 py-3 text-center">
          <div className="text-xs text-muted">{t("strength")}</div>
          <div className="font-display text-2xl font-bold tabular-nums">{l.strengthCoefficient.toFixed(2)}</div>
        </div>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">{t("topPlayers")}</h2>
          <div className="card-elevated divide-y divide-line rounded-2xl p-2">
            {top.map((p, i) => <RankRow key={p.slug} player={p} rank={i + 1} />)}
          </div>
          <Link href={`/rankings?league=${l.slug}`} className="btn btn-ghost mt-4 h-10 px-4 text-sm">{t("allRankings")}</Link>
        </section>
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">{t("clubsTitle")}</h2>
          <div className="grid gap-2">
            {clubs.slice(0, 60).map((c) => (
              <Link key={c.slug} href={`/clubs/${c.slug}`} className="card-elevated hover-lift flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm">
                <ClubCrest name={c.name} logoUrl={c.logoUrl} size={22} /> <span className="truncate font-medium">{c.name}</span>
              </Link>
            ))}
          </div>
          {clubs.length > 60 && <p className="mt-3 text-sm text-muted">{t("moreClubs", { n: clubs.length - 60 })}</p>}
        </section>
      </div>
    </div>
  );
}
