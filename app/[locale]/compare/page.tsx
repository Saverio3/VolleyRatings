import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { getPlayer, getRadar, getPlayerSeasons, getPlayerVitals } from "@/lib/data";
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
    const [p, radar, seasons, vitals] = await Promise.all([getPlayer(slug), getRadar(slug), getPlayerSeasons(slug), getPlayerVitals(slug)]);
    if (!p) return null;
    const age = (() => {
      if (!vitals.dob) return null; const d = new Date(vitals.dob); if (isNaN(+d)) return null;
      const now = new Date(); let a = now.getFullYear() - d.getFullYear();
      if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) a--;
      return a >= 0 && a < 70 ? a : null;
    })();
    const mapped = seasons.map((s) => ({
      season: s.season, matches: s.matches, sets: s.sets, kills: s.kills, attackErrors: s.attackErrors,
      attempts: s.attempts, blocks: s.blocks, digs: s.digs ?? 0, aces: s.aces, receptions: s.receptions,
      points: s.points, rating: s.rating,
    }));
    const seasonList = mapped.length ? mapped : [{
      season: p.season, matches: 0, sets: 0, kills: p.stats.kills, attackErrors: p.stats.attackErrors,
      attempts: p.stats.attempts, blocks: p.stats.blocks, digs: p.stats.digs, aces: p.stats.aces,
      receptions: p.stats.receptions, points: 0, rating: p.rating,
    }];
    return {
      slug: p.slug, name: tc(p.name), position: p.position, nationality: p.nationality ?? vitals.nationality,
      club: p.club.name, country: p.club.country, league: p.league.name, logoUrl: p.club.logoUrl,
      rating: p.rating, percentile: p.percentile,
      age, heightCm: vitals.heightCm, weightKg: vitals.weightKg,
      spikeReachCm: vitals.spikeReachCm, blockReachCm: vitals.blockReachCm,
      dominantHand: vitals.dominantHand, birthplace: vitals.birthplace,
      radar: radar.data ?? [], seasons: seasonList,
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
