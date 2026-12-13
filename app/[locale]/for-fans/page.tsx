import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/site/Prose";
import { Scale, Trophy, Search } from "lucide-react";

export const metadata: Metadata = {
  title: "For fans — VolleyRatings",
  description: "Settle the debates. Rankings, head-to-head comparisons and league-adjusted ratings for volleyball fans.",
};

const features = [
  { icon: Trophy, title: "Rankings that mean something", body: "Not raw kills — league-adjusted ratings that weigh who a player did it against." },
  { icon: Scale, title: "Head-to-head", body: "Put any two players side by side and see who really edges it, position by position." },
  { icon: Search, title: "Explore every league", body: "Browse the whole database free. Follow your club, your country, your favourites." },
];

export default function ForFansPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div className="mx-auto max-w-content px-4 py-14 sm:px-6">
      <PageHeader title="Argue with numbers, not vibes" lead="Everything you need to settle the debate — free." />
      <div className="grid gap-5 sm:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="card rounded-2xl p-6">
            <f.icon className="h-7 w-7 text-volt" />
            <h2 className="mt-3 font-display text-lg font-bold">{f.title}</h2>
            <p className="mt-1.5 text-muted">{f.body}</p>
          </div>
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link href="/rankings" className="btn btn-primary h-12 px-6">See the rankings</Link>
      </div>
    </div>
  );
}
