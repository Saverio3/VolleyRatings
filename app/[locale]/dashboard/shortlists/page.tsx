import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Bookmark } from "lucide-react";
import { getAccount } from "@/lib/auth";
import { getShortlistsFull } from "@/lib/workspace-reads";
import { supabaseConfigured } from "@/lib/supabase/server";
import { ShortlistsManager } from "@/components/workspace/ShortlistsManager";

export const metadata: Metadata = { title: "Shortlists — VolleyRatings", robots: { index: false } };

export default async function ShortlistsPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  if (!supabaseConfigured()) redirect("/");
  const account = await getAccount();
  if (!account) redirect("/login");
  const lists = await getShortlistsFull();

  return (
    <div className="mx-auto max-w-wide px-4 py-8 sm:px-6">
      <div className="mb-5">
        <div className="flex items-center gap-2 text-sm text-volt"><Bookmark className="h-4 w-4" /> <span className="font-semibold">Shortlists</span></div>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Your shortlists</h1>
        <p className="mt-1 text-muted">Organise targets into colour-coded lists, with a note on every player.</p>
      </div>
      <ShortlistsManager lists={lists} />
    </div>
  );
}
