import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Gauge, Target, IdCard, LineChart, ArrowRight, Lock } from "lucide-react";
import { MarketingHero, FeatureCard } from "@/components/marketing/MarketingHero";
import { ScoreCardMini, GrowthCurveViz, OddsBars } from "@/components/marketing/Visuals";

export const metadata: Metadata = {
  title: "Volleyball recruiting ratings for high-school players — VolleyRatings",
  description: "High-school volleyball players: turn your stats into a 1–99 rating colleges understand, see your real odds of playing D1, D2, NAIA or JUCO, and share a recruiting card.",
  alternates: { canonical: "/students" },
};

const features = [
  { icon: Gauge, title: "Your 1–99 rating", body: "Your season turned into a single, league-adjusted number on the same scale as college and pro players — so coaches can place you instantly." },
  { icon: Target, title: "Your recruiting odds", body: "Your realistic chance of playing at each level — D1, D2, NAIA or JUCO — based on how players like you actually progressed." },
  { icon: IdCard, title: "A card you can share", body: "A clean player card for your recruiting profile and socials. No photo required — students are silhouette-only by default." },
  { icon: LineChart, title: "Your growth", body: "Track your rating season on season, so college coaches see your trajectory, not just a single snapshot." },
];

export default function StudentsPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div>
      <MarketingHero
        eyebrow="For high-school players & families"
        title="Get seen. Get recruited."
        lead="Turn your stats into a rating colleges actually understand — and see your real odds of playing at the next level, on one scale that runs from high school to the pros."
        primary={{ href: "/signup", label: "Get your rating" }}
        secondary={{ href: "/rankings", label: "See the rankings" }}
        stats={[{ value: "76k+", label: "Players rated" }, { value: "70", label: "Leagues" }, { value: "1–99", label: "One global scale" }]}
      />

      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold tracking-tight">What you get</h2>
          <p className="mt-3 text-muted">Everything a recruit needs to show where they stand — honestly.</p>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {features.map((f) => <FeatureCard key={f.title} {...f} />)}
        </div>
      </section>

      <section className="mx-auto max-w-wide px-4 pb-4 sm:px-6">
        <div className="mb-6 max-w-2xl"><h2 className="font-display text-3xl font-extrabold tracking-tight">What you&apos;ll see</h2><p className="mt-3 text-muted">Your card, your odds and your trajectory — the way college coaches read a recruit.</p></div>
        <div className="grid items-center gap-6 lg:grid-cols-[260px_1fr_1fr]">
          <ScoreCardMini name="Your name" rating={86} pos="OH · Outside" club="Your high school" badge="GOLD" />
          <OddsBars title="Your recruiting odds" note="Illustrative — your real odds appear on your profile." rows={[
            { label: "NAIA / JUCO", pct: 88, color: "rgb(var(--azure))" },
            { label: "NCAA D2", pct: 64, color: "rgb(var(--volt))" },
            { label: "NCAA D1", pct: 37, color: "rgb(var(--amber))" },
          ]} />
          <GrowthCurveViz caption="Your rating, season on season — illustrative." />
        </div>
      </section>

      <section className="mx-auto max-w-wide px-4 pb-16 sm:px-6">
        <div className="card-elevated ring-gradient relative overflow-hidden rounded-3xl p-8 sm:p-10">
          <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-volt/10 blur-3xl" />
          <span className="chip text-volt"><Lock className="h-3.5 w-3.5" /> Player Pro</span>
          <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight">Unlock your recruiting odds</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted">Your rating and card are free. Go Player Pro to unlock your level-by-level recruiting odds, your growth curve and a shareable profile coaches can trust.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/pricing" className="btn btn-primary btn-lg">Unlock now <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/rankings" className="btn btn-outline btn-lg">Explore rankings</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
