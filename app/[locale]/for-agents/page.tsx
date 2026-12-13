import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/site/Prose";
import { Scale, Sparkles, FileBadge, Bookmark } from "lucide-react";

export const metadata: Metadata = {
  title: "For agents — VolleyRatings",
  description: "Make the data case for your players: comparable ratings, smart search, shortlists and shareable one-page reports.",
};

const features = [
  { icon: FileBadge, title: "Make the case", body: "Export a clean one-page rating report for any player you represent — percentile, profile and cross-league context a club can trust." },
  { icon: Scale, title: "Prove the comparison", body: "Put your player next to the names a club already rates. Overlaid profiles and stats make the pitch for you." },
  { icon: Sparkles, title: "Find the fit", body: "Smart search surfaces the roles and leagues where your player's profile is genuinely scarce." },
  { icon: Bookmark, title: "Track your book", body: "Shortlist and note every player you manage, with alerts when their rating moves." },
];

export default function ForAgentsPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div className="mx-auto max-w-content px-4 py-14 sm:px-6">
      <PageHeader title="Your players, backed by numbers" lead="Pro gives agents the full toolkit to represent talent with evidence." />
      <div className="grid gap-5 sm:grid-cols-2">
        {features.map((f) => (
          <div key={f.title} className="card rounded-2xl p-6">
            <f.icon className="h-7 w-7 text-volt" />
            <h2 className="mt-3 font-display text-lg font-bold">{f.title}</h2>
            <p className="mt-1.5 text-muted">{f.body}</p>
          </div>
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link href="/pricing" className="btn btn-primary h-12 px-6">See Pro pricing</Link>
      </div>
    </div>
  );
}
