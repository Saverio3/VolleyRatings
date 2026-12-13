import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { isAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { supabaseConfigured } from "@/lib/supabase/server";
import { currentPeriod } from "@/lib/usage";
import { topPlayerSlugs } from "@/lib/data";
import { CorrectionRow } from "@/components/admin/CorrectionRow";
import { Users, CreditCard, FileText, Inbox } from "lucide-react";

export const metadata: Metadata = { title: "Admin — VolleyRatings", robots: { index: false } };

async function count(db: ReturnType<typeof createAdminClient>, table: string, filter?: (q: any) => any) {
  let q = db.from(table).select("*", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count } = await q;
  return count ?? 0;
}

export default async function AdminPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  if (!supabaseConfigured() || !(await isAdmin())) notFound();

  const db = createAdminClient();
  const [users, free, pro, club, openCorr] = await Promise.all([
    count(db, "profiles"),
    count(db, "profiles", (q) => q.eq("plan", "free")),
    count(db, "profiles", (q) => q.eq("plan", "pro")),
    count(db, "profiles", (q) => q.eq("plan", "club")),
    count(db, "corrections", (q) => q.eq("status", "open")),
  ]);
  const { data: corrections } = await db.from("corrections").select("*").eq("status", "open").order("created_at", { ascending: false }).limit(50);
  const { data: usageRows } = await db.from("usage_counters").select("pdf_exports, ai_searches").eq("period", currentPeriod());
  const pdfThisMonth = (usageRows ?? []).reduce((s: number, r: any) => s + (r.pdf_exports ?? 0), 0);

  const kpis = [
    { icon: Users, label: "Users", value: users },
    { icon: CreditCard, label: "Paid (Pro+Club)", value: pro + club },
    { icon: FileText, label: "PDFs this month", value: pdfThisMonth },
    { icon: Inbox, label: "Open corrections", value: openCorr },
  ];

  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Admin</h1>
      <p className="mt-1 text-muted">Platform overview and the data-correction queue.</p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="card rounded-2xl p-5">
            <k.icon className="h-5 w-5 text-volt" />
            <div className="mt-3 font-display text-3xl font-extrabold tabular-nums">{k.value}</div>
            <div className="text-sm text-muted">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[["Free", free], ["Pro", pro], ["Club", club]].map(([label, n]) => (
          <div key={label as string} className="card flex items-center justify-between rounded-2xl p-4">
            <span className="text-muted">{label}</span><span className="font-display text-xl font-bold tabular-nums">{n as number}</span>
          </div>
        ))}
      </div>

      <section className="mt-10">
        <h2 className="mb-3 font-display text-xl font-bold">Correction queue</h2>
        <div className="card rounded-2xl">
          {(corrections ?? []).length === 0
            ? <p className="px-4 py-10 text-center text-muted">No open corrections.</p>
            : (corrections ?? []).map((c: any) => <CorrectionRow key={c.id} c={c} />)}
        </div>
      </section>

      <p className="mt-6 text-xs text-muted">Catalog: {topPlayerSlugs(100000).length.toLocaleString()} rated players in the current snapshot.</p>
    </div>
  );
}
