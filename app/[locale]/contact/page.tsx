import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/site/Prose";
import { ContactForm } from "@/components/site/ContactForm";
import { site } from "@/lib/config/site";

export const metadata: Metadata = { title: "Contact — VolleyRatings", description: "Get in touch with the VolleyRatings team.", alternates: { canonical: "/contact" } };

export default function ContactPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
      <span className="chip text-volt mb-4 inline-flex">Contact</span>
      <PageHeader title="Get in touch" lead={`Questions, data corrections or partnership ideas — we reply within ${site.replyWindow}.`} />
      <ContactForm />
      <p className="mt-4 text-center text-sm text-muted">Or email <a href={`mailto:${site.contactEmail}`} className="text-volt underline">{site.contactEmail}</a></p>
    </div>
  );
}
