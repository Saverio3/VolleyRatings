import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { TrendingUp, Target, Users2, LineChart, ArrowRight, Lock } from "lucide-react";
import { MarketingHero, FeatureCard } from "@/components/marketing/MarketingHero";
import { GrowthCurveViz, OddsBars } from "@/components/marketing/Visuals";

export const metadata: Metadata = {
  title: "College volleyball stats & pro potential — VolleyRatings",
  description: "College volleyball players: see where you rank nationally, track your growth curve, and get an honest read on your pro potential at home and in Europe — from real college-to-pro data.",
  alternates: { canonical: "/college" },
};

const features = [
  { icon: LineChart, title: "Where you stand", body: "Your rating on the same league-adjusted scale the pros are measured on, with national and conference leaderboards." },
  { icon: TrendingUp, title: "Your pro outlook", body: "A percentile for how likely a player with your profile is to turn pro — from a model cross-validated on real outcomes." },
  { icon: Target, title: "The level you'd reach", body: "Your probability of reaching a top professional league, home or abroad — not just turning pro somewhere." },
  { icon: Users2, title: "Players you resemble", body: "The past college players whose numbers most look like yours — and where their careers went." },
];

export default function CollegePage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div>
      <MarketingHero
        eyebrow="For college athletes"
        title="Know your ceiling"
        lead="See how you stack up nationally, track your growth, and get an honest read on your pro potential at home and in Europe — grounded in real college-to-pro data, not hype."
        primary={{ href: "/prospects", label: "See the prospect board" }}
        secondary={{ href: "/players", label: "Find your profile" }}
        stats={[{ value: "13k+", label: "College players scored" }, { value: "2020–25", label: "Seasons covered" }, { value: "AUC .90", label: "Pro-prediction accuracy" }]}
      />

      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold tracking-tight">What your report shows</h2>
          <p className="mt-3 text-muted">Four honest signals — no invented promises.</p>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {features.map((f) => <FeatureCard key={f.title} {...f} />)}
        </div>
      </section>

      <section className="mx-auto max-w-wide px-4 pb-4 sm:px-6">
        <div className="mb-6 max-w-2xl"><h2 className="font-display text-3xl font-extrabold tracking-tight">Your pro outlook</h2><p className="mt-3 text-muted">The probabilities the model predicts well — and the trajectory behind them.</p></div>
        <div className="grid items-center gap-6 lg:grid-cols-2">
          <OddsBars title="Where you're headed" note="Illustrative — your real projection appears on your profile." rows={[
            { label: "Turn pro (any league)", pct: 42, color: "rgb(var(--volt))" },
            { label: "Reach a top league", pct: 18, color: "rgb(var(--amber))" },
            { label: "Play in Europe", pct: 29, color: "rgb(var(--azure))" },
          ]} />
          <GrowthCurveViz caption="College to pro — your rating and its projection, illustrative." />
        </div>
      </section>

      <section className="mx-auto max-w-wide px-4 pb-16 sm:px-6">
        <div className="card-elevated ring-gradient relative overflow-hidden rounded-3xl p-8 sm:p-10">
          <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-volt/10 blur-3xl" />
          <span className="chip text-volt"><Lock className="h-3.5 w-3.5" /> Player Pro</span>
          <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight">Honest by design</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted">We show the probability of turning pro and of reaching a top league, because those are what the data predicts well. We deliberately don&apos;t slap a single &quot;future rating&quot; on a player — where someone signs depends on far more than college stats.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/pricing" className="btn btn-primary btn-lg">Unlock your projection <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/prospects" className="btn btn-outline btn-lg">Explore prospects</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
