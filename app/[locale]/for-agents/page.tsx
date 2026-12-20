import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { FileBadge, Scale, Sparkles, Bookmark, ArrowRight } from "lucide-react";
import { MarketingHero, FeatureCard } from "@/components/marketing/MarketingHero";

export const metadata: Metadata = {
  title: "For agents — VolleyRatings",
  description: "Prove your players' level with league-adjusted ratings, head-to-head comparisons, smart search and shareable one-page reports.",
};

const features = [
  { icon: FileBadge, title: "Make the case", body: "Export a clean one-page report for any player you represent — rating, percentile, profile and cross-league context a buyer can trust." },
  { icon: Scale, title: "Prove the comparison", body: "Put your player next to the names a club already rates. Overlaid profiles and a stat table make the pitch for you." },
  { icon: Sparkles, title: "Find the fit", body: "Smart search surfaces the leagues and roles where your player's profile is genuinely scarce — and valuable." },
  { icon: Bookmark, title: "Track your book", body: "Shortlist and note every player you manage, with their rating and movement in one place." },
];

export default function ForAgentsPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div>
      <MarketingHero
        eyebrow="For agents"
        title="Your players, backed by numbers"
        lead="A Polish 84 means the same as a Brazilian 84. Give buyers across every league a rating they can trust — and a one-pager that sells the move."
        primary={{ href: "/pricing", label: "See Pro pricing" }}
        secondary={{ href: "/compare", label: "Try a comparison" }}
        stats={[{ value: "60", label: "Leagues, one scale" }, { value: "7", label: "Position-specific models" }, { value: "0–100", label: "Comparable rating" }]}
      />
      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2">
          {features.map((f) => <FeatureCard key={f.title} {...f} />)}
        </div>
        <div className="mt-10 text-center">
          <Link href="/pricing" className="btn btn-primary btn-lg">See Pro pricing <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
    </div>
  );
}
