export const revalidate = 0;
import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Trophy } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getPlayers, getLeagues } from "@/lib/data";
import type { Position } from "@/lib/data/types";
import { RankRow } from "@/components/cards/RankRow";
import { POSITIONS, positionMeta } from "@/lib/ui/scales";

export const metadata: Metadata = {
  title: "Rankings — VolleyRatings",
  description: "The top-rated volleyball players on one 1–99 scale, league-adjusted and filterable by gender, position and league.",
};

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function RankingsPage({
  params, searchParams,
}: { params: { locale: string }; searchParams: SP }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("rankings");
  const gender = ((one(searchParams.gender) === "men" ? "men" : "women") as "women" | "men");
  const position = one(searchParams.position) as Position | undefined;
  const league = one(searchParams.league);

  const [paged, leagues] = await Promise.all([
    getPlayers({ gender, position, league, sort: "rating", pageSize: 100 }),
    getLeagues(),
  ]);
  const rows = paged.rows;
  const genderLeagues = leagues.filter((l) => !("gender" in l) || (l as any).gender === gender);

  const qp = (extra: Record<string, string | undefined>) => {
    const sp = new URLSearchParams();
    sp.set("gender", gender);
    if (position) sp.set("position", position);
    if (league) sp.set("league", league);
    Object.entries(extra).forEach(([k, v]) => (v === undefined ? sp.delete(k) : sp.set(k, v)));
    return `/rankings?${sp.toString()}`;
  };
  const chip = (href: string, active: boolean, label: string) => (
    <Link href={href} className={`shrink-0 rounded-full border px-3.5 py-2 text-[0.8rem] font-semibold transition-colors ${active ? "border-volt text-fg ring-1 ring-inset ring-volt" : "border-line bg-surface2 text-muted hover:text-fg"}`}>{label}</Link>
  );

  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <header className="mb-6">
        <span className="chip text-volt"><Trophy className="h-3.5 w-3.5" /> Rankings</span>
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t("subtitle")}</p>
      </header>

      {/* gender toggle */}
      <div className="mb-4 inline-flex rounded-xl border border-line bg-surface2 p-1">
        {(["women", "men"] as const).map((g) => (
          <Link key={g} href={qp({ gender: g })} aria-pressed={gender === g}
            className={`rounded-lg px-5 py-2 text-sm font-bold capitalize transition-colors ${gender === g ? "bg-volt text-[#06130B]" : "text-muted hover:text-fg"}`}>
            {g}
          </Link>
        ))}
      </div>

      {/* position filter */}
      <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
        {chip(qp({ position: undefined }), !position, t("allPositions"))}
        {POSITIONS.map((p) => chip(qp({ position: p }), position === p, positionMeta[p].full))}
      </div>
      {/* league filter */}
      <div className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1">
        {chip(qp({ league: undefined }), !league, t("allLeagues"))}
        {genderLeagues.map((l) => chip(qp({ league: l.slug }), league === l.slug, l.name))}
      </div>

      <div className="card-elevated divide-y divide-line rounded-2xl p-2">
        {rows.length === 0
          ? <p className="px-4 py-12 text-center text-muted">{t("empty")}</p>
          : rows.map((p, i) => <RankRow key={p.slug} player={p} rank={i + 1} />)}
      </div>
    </div>
  );
}
