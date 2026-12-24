import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Scale, Target, Search, Layers, FileDown, ArrowRight, Lock } from "lucide-react";
import { MarketingHero, FeatureCard } from "@/components/marketing/MarketingHero";
import { RankSnapshot, OddsBars } from "@/components/marketing/Visuals";
import { getPlayers } from "@/lib/data";

export const metadata: Metadata = {
  title: "Volleyball scouting & recruiting software for coaches & clubs — VolleyRatings",
  description: "Coaches, clubs and agents: find, shortlist and compare volleyball talent anywhere on one league-adjusted scale, with squad-gap analysis, shadow teams, smart search and exports.",
  alternates: { canonical: "/coaches" },
};

const features = [
  { icon: Scale, title: "One comparable scale", body: "Players across 70 leagues on a single league-adjusted rating, so you can scout beyond the names you already know." },
  { icon: Target, title: "Squad-gap analysis", body: "See exactly where a roster is strong or thin by position — and which available players would lift it most." },
  { icon: Layers, title: "Shadow teams", body: "Build and compare target line-ups, then track how your shortlist moves across the season." },
  { icon: Search, title: "Smart search", body: "Filter the whole database by position, level, league, age and rating to surface undervalued signings fast." },
];

export default async function CoachesPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const top = await getPlayers({ gender: "women", position: "OH", sort: "rating", pageSize: 8 });
  const snap = top.rows.map((p) => ({ slug: p.slug, name: p.name, pos: p.position, league: p.league?.name ?? "—", rating: p.rating }));
  return (
    <div>
      <MarketingHero
        eyebrow="For coaches, clubs & agents"
        title="Scout the whole world"
        lead="One comparable scale across every league means you can find, shortlist and compare talent anywhere — not just the players already on your radar."
        primary={{ href: "/rankings", label: "Explore the rankings" }}
        secondary={{ href: "/contact", label: "Talk to us" }}
        stats={[{ value: "76k+", label: "Players rated" }, { value: "70", label: "Leagues" }, { value: "4,600+", label: "Clubs" }]}
      />

      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold tracking-tight">The scouting toolkit</h2>
          <p className="mt-3 text-muted">Everything you need to value and compare players — in one place.</p>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {features.map((f) => <FeatureCard key={f.title} {...f} />)}
        </div>
      </section>

      <section className="mx-auto max-w-wide px-4 pb-4 sm:px-6">
        <div className="mb-6 max-w-2xl"><h2 className="font-display text-3xl font-extrabold tracking-tight">Scout in seconds</h2><p className="mt-3 text-muted">Shortlist the best at any position, anywhere — then see where a roster needs depth.</p></div>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {snap.length > 0 ? <RankSnapshot title="Top outside hitters — available to scout" rows={snap} href="/rankings" /> : <div className="card-elevated rounded-3xl p-8 text-sm text-muted">Shortlist loads here.</div>}
          <OddsBars title="Squad depth by position" note="Illustrative — squad-gap analysis on the Scout plan." rows={[
            { label: "Outside hitter", pct: 82, color: "rgb(var(--volt))" },
            { label: "Middle blocker", pct: 54, color: "rgb(var(--azure))" },
            { label: "Setter", pct: 38, color: "rgb(var(--amber))" },
            { label: "Libero", pct: 67, color: "rgb(var(--volt))" },
          ]} />
        </div>
      </section>

      <section className="mx-auto max-w-wide px-4 pb-16 sm:px-6">
        <div className="card-elevated ring-gradient relative overflow-hidden rounded-3xl p-8 sm:p-10">
          <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-volt/10 blur-3xl" />
          <span className="chip text-volt"><Lock className="h-3.5 w-3.5" /> Scout plan</span>
          <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight">Built for decision-makers</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted">Browsing is free. The Scout plan unlocks squad-gap analysis, shadow teams, smart search and <span className="inline-flex items-center gap-1"><FileDown className="h-3.5 w-3.5" /> PDF exports</span> for your staff and board.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/pricing" className="btn btn-primary btn-lg">See plans <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/contact" className="btn btn-outline btn-lg">Talk to us</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
