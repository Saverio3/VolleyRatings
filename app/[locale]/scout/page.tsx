import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Lock, Target, ArrowRight } from "lucide-react";
import { getLeagues, getScoutResults, getScoutScatter, type ScoutFilters } from "@/lib/data";
import { getAccountPlan } from "@/lib/auth";
import { getSavedSlugs } from "@/lib/workspace-reads";
import { ScoutWorkbench } from "@/components/scout/ScoutWorkbench";

export const revalidate = 0;
export const metadata: Metadata = {
  title: "Find a Player — Scouting Workbench | VolleyRatings",
  description: "Filter 79,000+ rated volleyball players by rating, age, height, league, position and per-set skills. The advanced scouting discovery tool.",
};

const n = (v?: string) => (v != null && v !== "" && !isNaN(+v) ? +v : undefined);

export default async function ScoutPage({ params, searchParams }: { params: { locale: string }; searchParams: Record<string, string> }) {
  setRequestLocale(params.locale);
  const plan = await getAccountPlan();

  if (!plan.features.advancedFilters) {
    return (
      <div className="mx-auto max-w-wide px-4 py-16 sm:px-6">
        <div className="card-elevated ring-gradient relative mx-auto max-w-2xl overflow-hidden rounded-3xl p-8 text-center">
          <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-volt/10 blur-3xl" />
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-volt/15 text-volt"><Target className="h-6 w-6" /></span>
          <h1 className="font-display text-3xl font-extrabold">Find a Player</h1>
          <p className="mx-auto mt-3 max-w-md text-muted">The advanced scouting workbench — filter every rated player by rating, age, height, league, position and per-set skills, with AI search and a talent map. A Player Pro feature.</p>
          <Link href="/pricing" className="btn btn-primary mt-6 h-11 px-6"><Lock className="h-4 w-4" /> Unlock with Player Pro <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    );
  }

  const league = searchParams.league || "";
  const positions = (searchParams.positions || "").split(",").map((s) => s.trim()).filter(Boolean);
  const filters: ScoutFilters = {
    q: searchParams.q || undefined,
    positions: positions.length ? positions : undefined,
    gender: searchParams.gender || undefined,
    country: searchParams.country || undefined,
    leagues: league ? [league] : undefined,
    ratingMin: n(searchParams.ratingMin), ratingMax: n(searchParams.ratingMax),
    ageMin: n(searchParams.ageMin), ageMax: n(searchParams.ageMax),
    heightMin: n(searchParams.heightMin), heightMax: n(searchParams.heightMax),
    outlookMin: n(searchParams.outlookMin),
    killsPerSetMin: n(searchParams.killsPerSetMin), blocksPerSetMin: n(searchParams.blocksPerSetMin),
    acesPerSetMin: n(searchParams.acesPerSetMin), digsPerSetMin: n(searchParams.digsPerSetMin),
    hitPctMin: n(searchParams.hitPctMin),
    sort: searchParams.sort || "rating",
    page: n(searchParams.page) || 1, pageSize: 25,
  };

  const [leagues, paged, scatter, savedSlugs] = await Promise.all([
    getLeagues(), getScoutResults(filters), getScoutScatter(filters, 600), getSavedSlugs(),
  ]);

  const initial = {
    q: searchParams.q || "", gender: searchParams.gender || "", country: searchParams.country || "", league,
    positions, ratingMin: searchParams.ratingMin || "", ratingMax: searchParams.ratingMax || "",
    ageMin: searchParams.ageMin || "", ageMax: searchParams.ageMax || "",
    heightMin: searchParams.heightMin || "", heightMax: searchParams.heightMax || "",
    outlookMin: searchParams.outlookMin || "", killsPerSetMin: searchParams.killsPerSetMin || "",
    blocksPerSetMin: searchParams.blocksPerSetMin || "", acesPerSetMin: searchParams.acesPerSetMin || "",
    digsPerSetMin: searchParams.digsPerSetMin || "", hitPctMin: searchParams.hitPctMin || "",
    sort: searchParams.sort || "rating",
  };

  return (
    <div className="mx-auto max-w-wide px-4 py-8 sm:px-6">
      <div className="mb-5">
        <div className="flex items-center gap-2 text-sm text-volt"><Target className="h-4 w-4" /> <span className="font-semibold">Find a Player</span></div>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Scouting workbench</h1>
        <p className="mt-1 text-muted">Filter {paged.total.toLocaleString()} rated players across every tracked league — then shortlist, compare and map them.</p>
      </div>
      <ScoutWorkbench
        initial={initial}
        leagues={leagues}
        results={paged.rows}
        total={paged.total}
        page={paged.page}
        pageSize={paged.pageSize}
        scatter={scatter}
        savedSlugs={[...savedSlugs]}
      />
    </div>
  );
}
