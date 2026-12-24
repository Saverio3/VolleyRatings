import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Prose } from "@/components/site/Prose";
import { MarketingHero } from "@/components/marketing/MarketingHero";

export const metadata: Metadata = {
  title: "About — VolleyRatings",
  description: "Why VolleyRatings exists and how the ratings are built: opponent adjustment, shrinkage and cross-league comparison.",
  alternates: { canonical: "/about" },
};

export default function AboutPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div>
      <MarketingHero
        eyebrow="About"
        title="The scouting layer volleyball deserves"
        lead="Every rally throws off signal. Until now almost none of it told you how good a player really is — only how many points they piled up. VolleyRatings turns the raw numbers into a rating you can trust, and compare across leagues."
        primary={{ href: "/how-it-works", label: "How it works" }}
        secondary={{ href: "/players", label: "Explore players" }}
      />
      <div className="mx-auto max-w-content px-4 py-14 sm:px-6">
        <Prose>
          <h2>The problem</h2>
          <p>Raw volleyball stats lie. A hitter padding numbers against weak blocks looks identical to one scoring against a wall of arms. Totals reward volume and schedule, not ability — and nothing lets you compare a player in one league against a player in another.</p>

          <h2>Our approach</h2>
          <p>VolleyRatings starts from match data and does three things conventional stats don&apos;t:</p>
          <p><strong>Opponent adjustment.</strong> We model strength of schedule iteratively, so a kill against a strong defence counts for more than one against a weak defence.</p>
          <p><strong>Shrinkage.</strong> Small samples get pulled toward the position mean using empirical-Bayes estimation, so a 20-swing hot streak never outranks a full season of excellence.</p>
          <p><strong>Cross-league exchange rates.</strong> Each competition carries a strength coefficient, so players are genuinely comparable across borders.</p>
          <p>The result is a single 1–99 rating per position — shipped with a confidence range, because an honest estimate shows its uncertainty. See the full <Link href="/how-it-works">methodology</Link>.</p>

          <h2>Independence</h2>
          <p>VolleyRatings is independent and not affiliated with any league or federation. Ratings are statistical estimates, not official records or verdicts on a player&apos;s worth.</p>

          <h2>Who it&apos;s for</h2>
          <p>Clubs sizing up targets, agents building a case for their players, college athletes gauging their pro odds, and fans who want to argue with numbers instead of vibes. Explore it on the <Link href="/players">player database</Link> or see the <Link href="/pricing">plans</Link>.</p>
        </Prose>
      </div>
    </div>
  );
}
