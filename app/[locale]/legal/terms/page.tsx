import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { PageHeader, Prose } from "@/components/site/Prose";
import { site } from "@/lib/config/site";

export const metadata: Metadata = { title: "Terms of Service — VolleyRatings", description: "The terms governing use of VolleyRatings." };

export default function TermsPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div className="mx-auto max-w-content px-4 py-14 sm:px-6">
      <PageHeader title="Terms of Service" lead="Last updated 24 December 2026" />
      <Prose>
        <p>By using VolleyRatings you agree to these terms.</p>

        <h2>The service</h2>
        <p>VolleyRatings provides statistical ratings and scouting tools for volleyball. Ratings are estimates derived from match data and are provided for information only. They are not guarantees of ability or value, and decisions you make using them are your own responsibility.</p>

        <h2>Accounts & plans</h2>
        <p>You are responsible for keeping your login secure. Paid plans renew automatically until cancelled; you can cancel anytime from your account, keeping access until the end of the billing period. A 7-day free trial applies to Pro and Club unless stated otherwise.</p>

        <h2>Acceptable use</h2>
        <p>Don't scrape, resell or redistribute the data in bulk, attempt to disrupt the service, or use it unlawfully. API access, where included, is subject to fair-use limits.</p>

        <h2>Intellectual property & club badges</h2>
        <p>The VolleyRatings name, ratings, original text and graphics are ours. Club, league, university and school names, logos and badges are the trademarks of their respective owners. Where we show a logo it is used solely to identify the relevant club, league or school (nominative use), at small size and alongside a link to it — we claim no ownership, affiliation or endorsement, and some badges are contributed by our users rather than uploaded by us.</p>
        <p>If you own one of these marks and would prefer it corrected or removed, email <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a> and we will act promptly.</p>

        <h2>Independence & liability</h2>
        <p>VolleyRatings is independent and not affiliated with any league or federation. The service is provided "as is"; to the extent permitted by law we exclude liability for losses arising from reliance on the ratings.</p>

        <h2>Changes</h2>
        <p>We may update these terms; material changes will be notified in-app. Questions: <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.</p>
      </Prose>
    </div>
  );
}
