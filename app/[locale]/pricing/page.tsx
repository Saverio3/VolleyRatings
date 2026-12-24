import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { plans } from "@/lib/config/plans";
import { getAccount } from "@/lib/auth";
import { stripeConfigured } from "@/lib/stripe/server";
import { PricingClient } from "@/components/pricing/PricingClient";

export const metadata: Metadata = {
  title: "Pricing — VolleyRatings",
  description: "Free to explore every volleyball rating. Pro and Club plans unlock the full scouting toolkit, squad gap analysis and branded reports.",
  alternates: { canonical: "/pricing" },
};

export default async function PricingPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("pricing");
  const account = await getAccount();

  const view = plans.map((p) => ({
    key: p.key, name: p.name, blurb: p.blurb, seats: p.seats,
    priceMonthly: p.priceMonthly, priceYearly: p.priceYearly, highlights: p.highlights,
  }));

  return (
    <div className="mx-auto max-w-wide px-4 py-14 sm:px-6">
      <header className="mx-auto mb-12 max-w-2xl text-center">
        <span className="chip text-volt">Plans &amp; pricing</span>
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{t("title")}</h1>
        <p className="mt-4 text-lg text-muted">{t("subtitle")}</p>
      </header>
      <PricingClient plans={view} currentPlan={account?.plan ?? null} billingAvailable={stripeConfigured()} />
    </div>
  );
}
