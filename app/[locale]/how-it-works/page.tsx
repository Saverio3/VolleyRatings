import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Swords, Shrink, Globe2, LayoutGrid, Gauge, BadgeCheck, ArrowRight } from "lucide-react";
import { MarketingHero } from "@/components/marketing/MarketingHero";

export const metadata: Metadata = {
  title: "How it works — VolleyRatings methodology",
  description: "How VolleyRatings turns box scores into comparable, league-adjusted, position-specific ratings — with opponent adjustment, shrinkage, cross-league bridging and confidence bands.",
};

const steps = [
  { icon: Swords, title: "Opponent adjustment", body: "A kill against a wall of arms is worth more than one against a weak block. We model strength of schedule so production is judged against who it came against, not just how much there was." },
  { icon: Shrink, title: "Shrinkage", body: "Small samples are pulled toward the position mean with empirical-Bayes estimation, so a 20-swing hot streak never outranks a full season of excellence. Thin samples read as ranges, not false precision." },
  { icon: Globe2, title: "Cross-league bridging", body: "Players who move between leagues anchor a bridge model that puts every competition on one scale. A rating of 84 means the same thing in Poland, Brazil or Turkey." },
  { icon: LayoutGrid, title: "Position-specific models", body: "Outsides, opposites, middles, setters and liberos are each scored on what their role actually does — attack, block, serve, dig and reception weighted per position." },
  { icon: Gauge, title: "A single 0–100 rating", body: "Everything resolves to one number per player, with a confidence band. The best in the world sit in the 90s; the broad elite 85–95; the median around the middle." },
  { icon: BadgeCheck, title: "Validated, not asserted", body: "Ratings are checked against real awards and all-star selections, and against how players perform after moving leagues — so the scale earns trust instead of claiming it." },
];

export default function HowItWorksPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div>
      <MarketingHero
        eyebrow="Methodology"
        title="How the ratings are built"
        lead="Raw volleyball stats reward volume and schedule, not ability — and nothing lets you compare across leagues. Here's how VolleyRatings fixes that, and where it's honest about what it can't know."
        primary={{ href: "/players", label: "Explore the database" }}
        secondary={{ href: "/rankings", label: "See the rankings" }}
      />

      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map((s) => (
            <div key={s.title} className="card-elevated p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-volt/12 text-volt"><s.icon className="h-5 w-5" /></div>
              <h2 className="mt-4 font-display text-lg font-bold">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-content px-4 pb-10 sm:px-6">
        <div className="card-elevated rounded-3xl border-l-2 border-l-azure p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold">What we don&apos;t pretend to know</h2>
          <p className="mt-3 leading-relaxed text-muted">
            Liberos are the hardest position to rate from box scores — digs and reception reflect a team&apos;s system as much
            as a player&apos;s skill — so those ratings carry a lower-confidence flag. For college prospects we predict the
            probability of turning pro and of reaching a top league, but not a precise future rating, because where a
            player signs depends on more than her numbers. Honest uncertainty beats false precision.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/about" className="btn btn-outline">Why we built this</Link>
            <Link href="/prospects" className="btn btn-primary">See the prospect model <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
