import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { PageHeader, Prose } from "@/components/site/Prose";
import { site } from "@/lib/config/site";

export const metadata: Metadata = { title: "GDPR — VolleyRatings", description: "VolleyRatings' GDPR commitments and how players can exercise their rights." };

export default function GdprPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div className="mx-auto max-w-content px-4 py-14 sm:px-6">
      <PageHeader title="GDPR notice" lead="Our lawful basis, and how players and users exercise their rights." />
      <Prose>
        <h2>Lawful basis</h2>
        <p>For account holders, we process data to perform our contract with you. For published player statistics and ratings, our lawful basis is <strong>legitimate interest</strong>: providing a sports-analytics service covering athletes' public professional performance. We have carried out a balancing assessment and limit processing to performance-related data only — never special-category data such as health, injury or medical information.</p>

        <h2>Player rights & opt-out</h2>
        <p>If you are a player, you can object to the processing of your data, request corrections, or ask for removal. Email <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a> from an address we can reasonably verify and we will action valid requests without undue delay, and within one month.</p>

        <h2>User rights</h2>
        <p>Account holders can access, rectify, export, restrict, object to or erase their personal data at any time via the account page or by contacting us.</p>

        <h2>Transfers & processors</h2>
        <p>We use a small number of processors (hosting, database, payments, email) under appropriate safeguards. We do not sell personal data.</p>

        <h2>Complaints</h2>
        <p>You may lodge a complaint with your local supervisory authority (in the UK, the ICO). We'd appreciate the chance to resolve concerns first — <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.</p>
      </Prose>
    </div>
  );
}
