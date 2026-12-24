import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Trophy, Scale, Globe2, Repeat, ArrowRight } from "lucide-react";
import { MarketingHero, FeatureCard } from "@/components/marketing/MarketingHero";
import { RankSnapshot, ScoreCardMini } from "@/components/marketing/Visuals";
import { getPlayers } from "@/lib/data";

export const metadata: Metadata = {
  title: "Pro volleyball player rankings & ratings — VolleyRatings",
  description: "Professional volleyball players: see exactly where you rank in the world by position and league, on one league-adjusted 1–99 scale that makes cross-league comparison real.",
  alternates: { canonical: "/pro" },
};

const features = [
  { icon: Trophy, title: "Your world ranking", body: "Where you sit among the best in the world — overall, by position, and inside your league." },
  { icon: Scale, title: "League-adjusted", body: "A Polish 88 and a Brazilian 88 mean the same thing, so your level travels across borders." },
  { icon: Globe2, title: "Every league, one scale", body: "70 leagues from your domestic championship to the Champions League, measured the same way." },
  { icon: Repeat, title: "Transfer context", body: "How you compare to players at the clubs and in the leagues you could move to next." },
];

export default async function ProPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const top = await getPlayers({ gender: "women", sort: "rating", pageSize: 8 });
  const snap = top.rows.map((p) => ({ slug: p.slug, name: p.name, pos: p.position, league: p.league?.name ?? "—", rating: p.rating }));
  return (
    <div>
      <MarketingHero
        eyebrow="For professional players"
        title="See exactly where you stand"
        lead="One league-adjusted rating places you against the best in the world — by position, by league, across 70 competitions — so your level is clear wherever you play."
        primary={{ href: "/rankings", label: "See the rankings" }}
        secondary={{ href: "/players", label: "Find your profile" }}
        stats={[{ value: "76k+", label: "Players rated" }, { value: "70", label: "Leagues" }, { value: "1–99", label: "One global scale" }]}
      />

      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold tracking-tight">Your level, made comparable</h2>
          <p className="mt-3 text-muted">The scouting layer the sport never had — now it works for you.</p>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {features.map((f) => <FeatureCard key={f.title} {...f} />)}
        </div>
      </section>

      <section className="mx-auto max-w-wide px-4 pb-4 sm:px-6">
        <div className="mb-6 max-w-2xl"><h2 className="font-display text-3xl font-extrabold tracking-tight">Where you&apos;d stand</h2><p className="mt-3 text-muted">Real players, live from the rankings — this is the company you&apos;re measured against.</p></div>
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_280px]">
          {snap.length > 0 ? <RankSnapshot title="Top rated — women" rows={snap} /> : <div className="card-elevated rounded-3xl p-8 text-sm text-muted">Rankings load here.</div>}
          <div className="hidden lg:block"><ScoreCardMini name={snap[0] ? snap[0].name : "Top player"} rating={snap[0]?.rating ? Math.round(snap[0].rating) : 99} pos={snap[0]?.pos ?? "OPP"} club={snap[0]?.league ?? "—"} badge="#1" /></div>
        </div>
      </section>

      <section className="mx-auto max-w-wide px-4 pb-16 sm:px-6">
        <div className="card-elevated rounded-3xl p-8 sm:p-10">
          <h2 className="font-display text-2xl font-extrabold tracking-tight">Claim your profile</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted">Every rated player has a profile. Create a free account to follow your ranking, and go Player Pro to verify your card and share it with clubs and agents.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/rankings" className="btn btn-primary btn-lg">See the rankings <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/pricing" className="btn btn-outline btn-lg">Player Pro</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
