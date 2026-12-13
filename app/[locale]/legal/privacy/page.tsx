import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PageHeader, Prose } from "@/components/site/Prose";
import { site } from "@/lib/config/site";

export const metadata: Metadata = { title: "Privacy Policy — VolleyRatings", description: "How VolleyRatings handles personal data." };

export default function PrivacyPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div className="mx-auto max-w-content px-4 py-14 sm:px-6">
      <PageHeader title="Privacy Policy" lead="Last updated 13 December 2026" />
      <Prose>
        <p>This policy explains what personal data VolleyRatings processes and why. We are the data controller for the purposes of UK GDPR and the EU GDPR.</p>

        <h2>Account data</h2>
        <p>When you create an account we store your email, name, chosen language, plan and the players, searches and notes you save. We use this to provide the service and nothing else. You can edit or delete it from your <Link href="/account">account</Link> at any time.</p>

        <h2>Player data</h2>
        <p>VolleyRatings publishes performance statistics and derived ratings for volleyball players acting in their professional, public capacity. We process this limited, performance-related data on the basis of <strong>legitimate interest</strong> (providing a sports-analytics service), balanced against the rights of the individuals concerned. We do not publish special-category data such as health or injury information.</p>
        <p>If you are a player and wish to object to processing or request correction, email <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a> and we will respond without undue delay.</p>

        <h2>Payments</h2>
        <p>Payments are handled by Stripe. We never see or store your card details — only a customer reference and your plan status.</p>

        <h2>Your rights</h2>
        <p>You have the right to access, correct, export, restrict or delete your personal data, and to object to processing. Contact <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a> to exercise any of these.</p>

        <h2>Retention</h2>
        <p>Account data is kept while your account is active and deleted on request. Aggregated, non-identifying statistics may be retained.</p>

        <p>Questions? See our <Link href="/legal/gdpr">GDPR notice</Link> or <Link href="/contact">contact us</Link>.</p>
      </Prose>
    </div>
  );
}
