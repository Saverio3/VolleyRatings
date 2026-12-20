import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Target, FileBadge, Users, Share2, ArrowRight } from "lucide-react";
import { MarketingHero, FeatureCard } from "@/components/marketing/MarketingHero";

export const metadata: Metadata = {
  title: "For clubs — VolleyRatings",
  description: "Squad gap analysis, ranked targets, branded scouting reports and collaborative shortlists for volleyball clubs.",
};

const features = [
  { icon: Target, title: "Squad gap analysis", body: "See where your roster sits against the league median at every position — with ranked targets, projected win-rate uplift and depth-risk flags." },
  { icon: FileBadge, title: "Branded reports", body: "Export clean PDF scouting reports with your club crest. Put a target in front of your board in one click." },
  { icon: Users, title: "Collaborate", body: "Three seats, shared shortlists and scout notes. Your whole recruitment team works from one source of truth." },
  { icon: Share2, title: "Unlimited + API", body: "Unlimited saves, exports and shadow teams, plus API access to pull league-adjusted ratings into your own tools." },
];

export default function ForClubsPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div>
      <MarketingHero
        eyebrow="For clubs & recruitment teams"
        title="Recruit with evidence, not hunches"
        lead="Find undervalued signings, see exactly where your squad is thin, and benchmark every target against players in your league — all on one league-adjusted scale."
        primary={{ href: "/pricing", label: "See Club pricing" }}
        secondary={{ href: "/dashboard/squad-gap", label: "Try squad analysis" }}
        stats={[{ value: "25k+", label: "Players rated" }, { value: "60", label: "Leagues" }, { value: "1,685", label: "Teams benchmarked" }]}
      />

      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2">
          {features.map((f) => <FeatureCard key={f.title} {...f} />)}
        </div>
      </section>

      <section className="mx-auto max-w-wide px-4 pb-6 sm:px-6">
        <div className="ring-gradient card-elevated relative overflow-hidden p-8 sm:p-12">
          <div className="pointer-events-none absolute inset-0 -z-10 grid-lines opacity-30" />
          <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">From shortlist to signing</h2>
          <ol className="mt-6 grid gap-6 sm:grid-cols-3">
            {[
              ["Spot the gap", "Open your club and read the position radar — where you're below the league, and by how much."],
              ["Rank the fixes", "Each weak position lists available players ordered by the win-rate uplift they'd bring."],
              ["Make the case", "Compare a target to names you already rate, then export a branded one-pager for the board."],
            ].map(([t, b], i) => (
              <li key={t}>
                <div className="num font-display text-3xl font-extrabold text-volt/40">{i + 1}</div>
                <h3 className="mt-1 font-display text-base font-bold">{t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{b}</p>
              </li>
            ))}
          </ol>
          <Link href="/pricing" className="btn btn-primary btn-lg mt-8">See Club pricing <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
    </div>
  );
}
