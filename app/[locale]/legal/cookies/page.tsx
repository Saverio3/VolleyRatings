import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { PageHeader, Prose } from "@/components/site/Prose";
import { site } from "@/lib/config/site";

export const metadata: Metadata = { title: "Cookie Policy — VolleyRatings", description: "How VolleyRatings uses cookies and local storage." };

export default function CookiesPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div className="mx-auto max-w-content px-4 py-14 sm:px-6">
      <PageHeader title="Cookie Policy" lead="Last updated 13 December 2026" />
      <Prose>
        <p>We keep cookies to the minimum needed to run the service.</p>

        <h2>Essential</h2>
        <p>Authentication cookies keep you signed in. These are strictly necessary and cannot be disabled while you use an account.</p>

        <h2>Preferences</h2>
        <p>We store your theme (light/dark) and language choice in your browser's local storage. This never leaves your device.</p>

        <h2>Analytics</h2>
        <p>We use privacy-friendly, aggregate analytics to understand which pages are used. These do not profile you individually or follow you across other sites.</p>

        <h2>No advertising cookies</h2>
        <p>We do not run third-party advertising or tracking cookies.</p>

        <p>Questions: <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.</p>
      </Prose>
    </div>
  );
}
