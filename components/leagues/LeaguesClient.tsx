"use client";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import { Flag } from "@/components/ui/Flag";

export type LeagueView = {
  slug: string; name: string; country: string; gender: string; tier: number; clubs: number; topName: string | null;
};

function tc(s: string) { return s.replace(/\b([A-ZÀ-Þ][A-ZÀ-Þ'’-]{1,})\b/g, (w) => w[0] + w.slice(1).toLowerCase()); }

export function LeaguesClient({ leagues }: { leagues: LeagueView[] }) {
  const t = useTranslations("leagues");
  const [gender, setGender] = useState<string>("all");
  const [country, setCountry] = useState<string>("all");

  const countries = useMemo(() => Array.from(new Set(leagues.map((l) => l.country))).sort(), [leagues]);
  const genders = useMemo(() => Array.from(new Set(leagues.map((l) => l.gender))).sort(), [leagues]);
  const shown = leagues.filter((l) => (gender === "all" || l.gender === gender) && (country === "all" || l.country === country));

  const chip = (active: boolean, label: React.ReactNode, onClick: () => void) => (
    <button onClick={onClick} className={`chip whitespace-nowrap ${active ? "!border-volt/60 !text-volt" : ""}`}>{label}</button>
  );

  return (
    <>
      {(genders.length > 1 || countries.length > 1) && (
        <div className="mb-6 space-y-2">
          {genders.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {chip(gender === "all", t("allGenders"), () => setGender("all"))}
              {genders.map((g) => chip(gender === g, <span className="capitalize">{g}</span>, () => setGender(g)))}
            </div>
          )}
          {countries.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {chip(country === "all", t("allCountries"), () => setCountry("all"))}
              {countries.map((c) => chip(country === c, <span className="flex items-center gap-1.5"><Flag country={c} /> {c}</span>, () => setCountry(c)))}
            </div>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {shown.map((l) => (
          <Link key={l.slug} href={`/leagues/${l.slug}`} className="card-elevated hover-lift group rounded-2xl p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <Flag country={l.country} size={30} />
                <div>
                  <div className="font-display font-bold group-hover:text-volt">{l.name}</div>
                  <div className="text-sm capitalize text-muted">{l.gender} · {t("tier", { n: l.tier })}</div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-volt" />
            </div>
            <div className="mt-4 border-t border-line pt-3 text-sm text-muted">{t("clubs", { n: l.clubs })}{l.topName && <> · {t("topRated")}: <span className="font-medium text-fg">{tc(l.topName)}</span></>}</div>
          </Link>
        ))}
      </div>
    </>
  );
}
