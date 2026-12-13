"use client";
import { useCallback, useTransition } from "react";
import { useRouter, usePathname } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { POSITIONS, positionMeta } from "@/lib/ui/scales";
import type { League } from "@/lib/data/types";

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
      if (key !== "page") next.delete("page");
      start(() => router.push(`${pathname}?${next.toString()}`));
    },
    [sp, pathname, router]
  );

  const sel = "h-10 rounded-lg border border-line bg-surface px-3 text-sm font-medium focus:border-volt";

  return (
    <div className={`flex flex-wrap items-center gap-2 ${pending ? "opacity-70" : ""}`}>
      <div className="relative flex-1 min-w-[200px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          defaultValue={sp.get("q") ?? ""}
          onChange={(e) => setParam("q", e.target.value)}
          placeholder={t("searchPlaceholder")}
          className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm focus:border-volt"
        />
      </div>

      <select className={sel} value={sp.get("position") ?? ""} onChange={(e) => setParam("position", e.target.value)}>
        <option value="">{t("allPositions")}</option>
        {POSITIONS.map((p) => <option key={p} value={p}>{positionMeta[p].full}</option>)}
      </select>

      <select className={sel} value={sp.get("league") ?? ""} onChange={(e) => setParam("league", e.target.value)}>
        <option value="">{t("allLeagues")}</option>
        {leagues.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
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
