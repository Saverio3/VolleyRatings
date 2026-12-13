import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/site/Prose";
import { Users, FileBadge, LayoutGrid, Share2 } from "lucide-react";

export const metadata: Metadata = {
  title: "For clubs — VolleyRatings",
  description: "Squad gap analysis, branded scouting reports and collaborative shortlists for volleyball clubs and agencies.",
};

const features = [
  { icon: LayoutGrid, title: "Squad gap analysis", body: "See where your squad sits against the league median at every position — and get ranked targets to fix the gaps." },
  { icon: FileBadge, title: "Branded reports", body: "Export clean PDF scouting reports with your club crest. Share a target's profile with your board in one click." },
  { icon: Users, title: "Collaboration", body: "Three seats, shared shortlists and notes. Your whole recruitment team works from the same source of truth." },
  { icon: Share2, title: "Unlimited everything", body: "Unlimited saves, exports and shadow teams, plus API access to pull ratings into your own tools." },
];

export default function ForClubsPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return (
    <div className="mx-auto max-w-content px-4 py-14 sm:px-6">
      <PageHeader title="Recruit with evidence, not hunches" lead="The Club plan turns VolleyRatings into your recruitment war room." />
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
        <Link href="/pricing" className="btn btn-primary h-12 px-6">See Club pricing</Link>
      </div>
    </div>
  );
}
