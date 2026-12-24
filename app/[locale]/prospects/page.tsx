import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { TrendingUp } from "lucide-react";
import { getProspects, getProspectCloud } from "@/lib/data";
import { ProspectsClient } from "@/components/prospects/ProspectsClient";

export const metadata: Metadata = {
  title: "Pro potential — NCAA prospects",
  description: "Which college volleyball players will turn pro, the level they're likely to reach, and the past players they most resemble.",
};

export default async function ProspectsPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const [prospects, cloud] = await Promise.all([getProspects({ limit: 120 }), getProspectCloud(800)]);

  return (
    <div className="court-bg">
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 -z-10 grid-lines opacity-40" />
        <div className="mx-auto max-w-wide px-4 py-14 sm:px-6">
          <span className="chip text-volt"><TrendingUp className="h-3.5 w-3.5" /> College → Pro model</span>
          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Pro potential</h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
            For every NCAA Division-I player: the probability she turns pro, the level she&apos;s likely to reach, and the
            past college players she most resembles. Trained on real college→pro outcomes and cross-validated.
          </p>
          <p className="mt-3 max-w-2xl text-sm text-muted">
            Pro and top-league probabilities are the model&apos;s strong, validated outputs. A precise future rating isn&apos;t
            shown on purpose — where a player signs depends on more than her college numbers.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-wide px-4 py-10 sm:px-6">
        <ProspectsClient prospects={prospects} cloud={cloud} />
      </section>
    </div>
  );
}
