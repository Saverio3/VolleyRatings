"use client";
import { useCallback, useTransition } from "react";
import { useRouter, usePathname } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { POSITIONS, positionMeta } from "@/lib/ui/scales";
import type { League } from "@/lib/data/types";

const COUNTRY_NAMES: Record<string, string> = {
  GR: "Greece", TR: "Turkey", RS: "Serbia", BG: "Bulgaria", ES: "Spain", CZ: "Czechia",
  HR: "Croatia", PT: "Portugal", FI: "Finland", HU: "Hungary", SK: "Slovakia", RO: "Romania",
  SE: "Sweden", CH: "Switzerland", BR: "Brazil", NO: "Norway", LV: "Latvia", LT: "Lithuania",
  IS: "Iceland", IL: "Israel", BA: "Bosnia", UA: "Ukraine", DE: "Germany", BE: "Belgium",
  SI: "Slovenia", IT: "Italy", FR: "France", US: "USA",
};
const SEASONS = Array.from({ length: 12 }, (_, i) => { const y = 2026 - i; return `${y}-${String(y + 1).slice(-2)}`; });

export function Filters({ leagues }: { leagues: League[] }) {
  const t = useTranslations("browse");
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();

  const setParam = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(sp.toString());
      if (value) next.set(key, value);
      else next.delete(key);
      if (key === "country") next.delete("league"); // reset league when country changes
      if (key !== "page") next.delete("page");
      start(() => router.push(`${pathname}?${next.toString()}`));
    },
    [sp, pathname, router]
  );

  const sel = "h-10 rounded-lg border border-line bg-surface px-3 text-sm font-medium focus:border-volt";
  const country = sp.get("country") ?? "";
  const countries = [...new Set(leagues.map((l) => l.country).filter(Boolean))].sort(
    (a, b) => (COUNTRY_NAMES[a] ?? a).localeCompare(COUNTRY_NAMES[b] ?? b)
  );
  const gender = sp.get("gender") ?? "";
  const leagueOpts = leagues.filter((l) => (!country || l.country === country) && (!gender || l.gender === gender));

  return (
    <div className={`flex flex-wrap items-center gap-2 ${pending ? "opacity-70" : ""}`}>
      <div className="relative flex-1 min-w-[180px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          defaultValue={sp.get("q") ?? ""}
          onChange={(e) => setParam("q", e.target.value)}
          placeholder={t("searchPlaceholder")}
          className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-volt"
        />
      </div>

      <select className={sel} value={sp.get("gender") ?? ""} onChange={(e) => setParam("gender", e.target.value)}>
        <option value="">All</option>
        <option value="women">Women</option>
        <option value="men">Men</option>
      </select>

      <select className={sel} value={country} onChange={(e) => setParam("country", e.target.value)}>
        <option value="">All countries</option>
        {countries.map((c) => <option key={c} value={c}>{COUNTRY_NAMES[c] ?? c}</option>)}
      </select>

      <select className={sel} value={sp.get("league") ?? ""} onChange={(e) => setParam("league", e.target.value)}>
        <option value="">{t("allLeagues")}</option>
        {leagueOpts.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
      </select>

      <select className={sel} value={sp.get("season") ?? ""} onChange={(e) => setParam("season", e.target.value)}>
        <option value="">All seasons</option>
        {SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>

      <select className={sel} value={sp.get("position") ?? ""} onChange={(e) => setParam("position", e.target.value)}>
        <option value="">{t("allPositions")}</option>
        {POSITIONS.map((p) => <option key={p} value={p}>{positionMeta[p].full}</option>)}
      </select>

      <select className={sel} value={sp.get("minRating") ?? ""} onChange={(e) => setParam("minRating", e.target.value)}>
        <option value="">Any rating</option>
        <option value="90">90+ (elite)</option>
        <option value="85">85+</option>
        <option value="80">80+</option>
        <option value="70">70+</option>
      </select>

      <select className={sel} value={sp.get("sort") ?? "rating"} onChange={(e) => setParam("sort", e.target.value)}>
        <option value="rating">{t("sortRating")}</option>
        <option value="percentile">{t("sortPercentile")}</option>
        <option value="kills">{t("sortKills")}</option>
        <option value="name">{t("sortName")}</option>
      </select>
    </div>
  );
}
