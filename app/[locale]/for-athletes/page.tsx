import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { TrendingUp, Target, Users2, LineChart, ArrowRight } from "lucide-react";
import { MarketingHero, FeatureCard } from "@/components/marketing/MarketingHero";

export const metadata: Metadata = {
  title: "For college athletes — VolleyRatings",
  description: "See your odds of turning pro, the level you're likely to reach, and the past college players you most resemble — built from real college-to-pro outcomes.",
};

const features = [
  { icon: TrendingUp, title: "Your pro outlook", body: "A percentile for how likely a player with your college profile is to turn pro — from a model cross-validated on real outcomes." },
  { icon: Target, title: "The level you'd reach", body: "Your probability of reaching a top professional league, not just turning pro somewhere." },
  { icon: Users2, title: "Players you resemble", body: "The past college players whose numbers most look like yours — and where their careers went." },
  { icon: LineChart, title: "Where you stand", body: "Your college rating on the same league-adjusted scale the pros are measured on, so the comparison is real." },
];

export default function ForAthletesPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div>
      <MarketingHero
        eyebrow="For college athletes & families"
        title="Know your odds of going pro"
        lead="Every NCAA Division-I player gets a pro outlook: the chance of turning pro, the level she's likely to reach, and the past players she most resembles — grounded in real college-to-pro data, not hype."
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

      <section className="mx-auto max-w-wide px-4 pb-6 sm:px-6">
        <div className="card-elevated rounded-3xl p-8 sm:p-10">
          <h2 className="font-display text-2xl font-extrabold tracking-tight">Honest by design</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted">
            We show the probability of turning pro and of reaching a top league, because those are what the data can
            predict well. We deliberately don&apos;t put a single &quot;future rating&quot; number on a player — where someone
            signs depends on far more than college stats, and a false number would do a disservice to the people making
            real decisions about their careers.
          </p>
          <Link href="/prospects" className="btn btn-primary btn-lg mt-7">Explore prospects <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
    </div>
  );
}
