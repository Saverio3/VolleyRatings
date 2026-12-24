import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Swords, Shrink, Globe2, LayoutGrid, Gauge, BadgeCheck, ArrowRight, FileText, Scale } from "lucide-react";
import { MarketingHero } from "@/components/marketing/MarketingHero";

export const metadata: Metadata = {
  title: "How it works — VolleyRatings methodology",
  description: "How VolleyRatings turns box scores into comparable, league-adjusted, position-specific 1–99 ratings — with opponent adjustment, shrinkage, cross-league bridging and confidence bands.",
  alternates: { canonical: "/how-it-works" },
};

const pipeline = [
  { icon: FileText, label: "Box scores" },
  { icon: Swords, label: "Opponent-adjust" },
  { icon: Shrink, label: "Shrinkage" },
  { icon: Globe2, label: "League bridge" },
  { icon: Gauge, label: "1–99 rating" },
];

const steps = [
  { icon: Swords, title: "Opponent adjustment", body: "A kill against a wall of arms is worth more than one against a weak block. We model strength of schedule so production is judged against who it came against, not just how much there was." },
  { icon: Shrink, title: "Shrinkage", body: "Small samples are pulled toward the position mean with empirical-Bayes estimation, so a 20-swing hot streak never outranks a full season. Thin samples read as ranges, not false precision." },
  { icon: Globe2, title: "Cross-league bridging", body: "Players who move between leagues anchor a bridge model that puts every competition on one scale. A rating of 84 means the same thing in Poland, Brazil or Turkey." },
  { icon: LayoutGrid, title: "Position-specific models", body: "Outsides, opposites, middles, setters and liberos are each scored on what their role actually does — attack, block, serve, dig and reception weighted per position." },
  { icon: Gauge, title: "A single 1–99 rating", body: "Everything resolves to one number per player, with a confidence band. The best in the world sit in the 90s; the broad elite 85–95; the median around the middle." },
  { icon: BadgeCheck, title: "Validated, not asserted", body: "Ratings are checked against real awards and all-star selections, and against how players perform after moving leagues — so the scale earns trust instead of claiming it." },
];

const bands = [
  { label: "Developmental", at: 18, color: "rgb(var(--muted))" },
  { label: "Solid", at: 46, color: "rgb(var(--azure))" },
  { label: "Elite", at: 72, color: "rgb(var(--volt))" },
  { label: "World-class", at: 92, color: "rgb(var(--amber))" },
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

      {/* Pipeline */}
      <section className="mx-auto max-w-wide px-4 pt-6 sm:px-6">
        <div className="card-elevated rounded-3xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold">From box score to one number</h2>
          <p className="mt-2 text-sm text-muted">Every stat line runs through the same pipeline before it becomes a rating.</p>
          <div className="mt-6 flex flex-wrap items-center gap-2 sm:gap-3">
            {pipeline.map((p, i) => (
              <div key={p.label} className="flex items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-2 rounded-xl border border-line bg-surface2 px-3 py-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-volt/12 text-volt"><p.icon className="h-4 w-4" /></span>
                  <span className="text-sm font-semibold">{p.label}</span>
                </div>
                {i < pipeline.length - 1 && <ArrowRight className="h-4 w-4 shrink-0 text-muted" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Scale visual */}
      <section className="mx-auto max-w-wide px-4 pt-6 sm:px-6">
        <div className="card-elevated rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-volt" />
            <h2 className="font-display text-xl font-bold">One scale, 1 to 99</h2>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-muted">Every player — high school to pro, any league — lands on the same calibrated scale, so a number means the same thing everywhere.</p>
          <div className="mt-8">
            <div className="relative h-4 w-full overflow-hidden rounded-full" style={{ background: "linear-gradient(90deg, rgb(var(--muted)/0.5), rgb(var(--azure)), rgb(var(--volt)), rgb(var(--amber)))" }}>
              {[20, 40, 60, 80, 99].map((n) => (
                <span key={n} className="absolute top-0 h-full w-px bg-bg/50" style={{ left: `${n}%` }} />
              ))}
            </div>
            <div className="relative mt-2 h-5 text-[0.7rem] text-muted">
              {[1, 20, 40, 60, 80, 99].map((n) => (
                <span key={n} className="num absolute -translate-x-1/2" style={{ left: `${Math.min(99, Math.max(2, n))}%` }}>{n}</span>
              ))}
            </div>
            <div className="relative mt-5 h-6">
              {bands.map((b) => (
                <span key={b.label} className="absolute -translate-x-1/2 text-xs font-semibold" style={{ left: `${b.at}%`, color: b.color }}>{b.label}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="mx-auto max-w-wide px-4 py-14 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.title} className="card-elevated p-6">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-volt/12 text-volt"><s.icon className="h-5 w-5" /></div>
                <span className="num font-display text-2xl font-extrabold text-line">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h2 className="mt-4 font-display text-lg font-bold">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Caveat */}
      <section className="mx-auto max-w-content px-4 pb-16 sm:px-6">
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
