import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { getPlayer, getProfile } from "@/lib/data";
import { getAccountPlan } from "@/lib/auth";
import { CompareView, type CompareItem } from "@/components/compare/CompareView";
import { Scale } from "lucide-react";

function tc(s: string) { return s.replace(/\b([A-ZÀ-Þ][A-ZÀ-Þ'’-]{1,})\b/g, (w) => w[0] + w.slice(1).toLowerCase()); }

export const metadata: Metadata = {
  title: "Compare Players — VolleyRatings",
  description: "Overlay volleyball players side by side: ratings, percentile profiles and season stats.",
};

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ComparePage({
  params, searchParams,
}: { params: { locale: string }; searchParams: SP }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("compare");

  const slugs = (one(searchParams.players) ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 5);
  const loaded = await Promise.all(slugs.map(async (slug) => {
    const [p, prof] = await Promise.all([getPlayer(slug), getProfile(slug)]);
    if (!p) return null;
    return {
      slug: p.slug, name: tc(p.name), position: p.position, nationality: p.nationality,
      club: p.club.name, country: p.club.country, league: p.league.name, logoUrl: p.club.logoUrl,
      rating: p.rating, percentile: p.percentile,
      stats: { killPct: p.stats.killPct, kills: p.stats.kills, blocks: p.stats.blocks, digs: p.stats.digs, aces: p.stats.aces, receptions: p.stats.receptions },
      radar: prof?.radar ?? [],
    } as CompareItem;
  }));
  const items = loaded.filter(Boolean) as CompareItem[];

  const plan = await getAccountPlan();
  const canUsePaid = (plan.limits?.compareSlots ?? 2) > 2;

  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <header className="mb-6">
        <span className="chip text-volt"><Scale className="h-3.5 w-3.5" /> Compare</span>
        <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t("subtitle")}</p>
      </header>
      <CompareView items={items} canUsePaid={canUsePaid} />
    </div>
  );
}
