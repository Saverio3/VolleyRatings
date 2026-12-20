import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Trophy, Scale, Search, ArrowRight } from "lucide-react";
import { MarketingHero, FeatureCard } from "@/components/marketing/MarketingHero";

export const metadata: Metadata = {
  title: "For fans — VolleyRatings",
  description: "Rankings that mean something, head-to-head comparisons and league-adjusted ratings — free for every volleyball fan.",
};

const features = [
  { icon: Trophy, title: "Rankings that mean something", body: "Not raw kills — league-adjusted ratings that weigh who a player did it against, by position and by league." },
  { icon: Scale, title: "Head-to-head", body: "Put any two players side by side and see who really edges it, skill by skill, on an overlaid profile." },
  { icon: Search, title: "Explore every league", body: "Browse the whole database free — follow your club, your country, your favourites across 60 leagues." },
];

export default function ForFansPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div>
      <MarketingHero
        eyebrow="For fans & media"
        title="Argue with numbers, not vibes"
        lead="Who's really the best opposite in the world? Which young outside is about to break out? Settle it with league-adjusted ratings — completely free."
        primary={{ href: "/rankings", label: "See the rankings" }}
        secondary={{ href: "/players", label: "Browse players" }}
        stats={[{ value: "Free", label: "Every player & ranking" }, { value: "25k+", label: "Players" }, { value: "60", label: "Leagues" }]}
      />
      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-3">
          {features.map((f) => <FeatureCard key={f.title} {...f} />)}
        </div>
        <div className="mt-10 text-center">
          <Link href="/rankings" className="btn btn-primary btn-lg">See the rankings <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
    </div>
  );
}
