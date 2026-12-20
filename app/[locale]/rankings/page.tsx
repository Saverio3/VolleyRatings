export const revalidate = 0;
import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getRankings, getLeagues } from "@/lib/data";
import type { Position } from "@/lib/data/types";
import { RankRow } from "@/components/cards/RankRow";
import { POSITIONS, positionMeta } from "@/lib/ui/scales";

export const metadata: Metadata = {
  title: "Rankings — VolleyRatings",
  description: "The top-rated volleyball players by opponent-adjusted VolleyRatings score, filterable by position and league.",
};

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function RankingsPage({
  params, searchParams,
}: { params: { locale: string }; searchParams: SP }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("rankings");
  const position = one(searchParams.position) as Position | undefined;
  const league = one(searchParams.league);

  const [rows, leagues] = await Promise.all([
    getRankings({ position, league, limit: 100 }),
    getLeagues(),
  ]);

  const tab = (href: string, active: boolean, label: string) => (
    <Link href={href} className={`chip whitespace-nowrap ${active ? "!border-volt/60 !text-volt" : ""}`}>{label}</Link>
  );
  const qp = (extra: Record<string, string | undefined>) => {
    const sp = new URLSearchParams();
    if (league) sp.set("league", league);
    Object.entries(extra).forEach(([k, v]) => (v ? sp.set(k, v) : sp.delete(k)));
    const s = sp.toString();
    return `/rankings${s ? `?${s}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <header className="mb-6">
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-muted">{t("subtitle")}</p>
      </header>

      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        {tab(qp({ position: undefined }), !position, t("allPositions"))}
        {POSITIONS.map((p) => tab(qp({ position: p }), position === p, positionMeta[p].full))}
      </div>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {tab(`/rankings${position ? `?position=${position}` : ""}`, !league, t("allLeagues"))}
        {leagues.map((l) => {
          const sp = new URLSearchParams(); sp.set("league", l.slug); if (position) sp.set("position", position);
          return tab(`/rankings?${sp.toString()}`, league === l.slug, l.name);
        })}
      </div>

      <div className="card-elevated divide-y divide-line rounded-2xl p-2">
        {rows.length === 0
          ? <p className="px-4 py-12 text-center text-muted">{t("empty")}</p>
          : rows.map((p, i) => <RankRow key={p.slug} player={p} rank={i + 1} />)}
      </div>
    </div>
  );
}
