import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAccount } from "@/lib/auth";
import { getPlan } from "@/lib/config/plans";
import { getClubById } from "@/lib/data";
import { AccountForm } from "@/components/account/AccountForm";
import { ManageBilling } from "@/components/account/ManageBilling";
import { supabaseConfigured } from "@/lib/supabase/server";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = { title: "Account — VolleyRatings", robots: { index: false } };

export default async function AccountPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  if (!supabaseConfigured()) return <NotConfigured />;
  const account = await getAccount();
  if (!account) redirect("/login");

  const plan = getPlan(account!.plan);
  const clubInfo = account!.affiliatedClubId ? await getClubById(account!.affiliatedClubId) : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Account</h1>
      <p className="mt-1 text-muted">{account!.email}</p>

      <section className="card mt-6 rounded-3xl p-6">
        <h2 className="mb-4 font-display text-lg font-bold">Profile</h2>
        <AccountForm initialName={account!.fullName ?? ""} initialLocale={account!.locale} initialClub={clubInfo} />
      </section>

      <section className="card mt-6 rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">Plan</h2>
            <p className="mt-1 text-sm text-muted">
              You're on <span className="font-semibold text-fg">{plan.name}</span>
              {plan.priceMonthly ? ` · £${plan.priceMonthly}/mo` : " · free"}
            </p>
          </div>
          {account!.plan === "free"
            ? <Link href="/pricing" className="btn btn-primary h-10 px-4 text-sm">Upgrade</Link>
            : <ManageBilling />}
        </div>
      </section>

      <p className="mt-6 flex items-center gap-2 text-xs text-muted">
        <ShieldCheck className="h-4 w-4" /> Your data is private. See our <Link href="/privacy" className="underline">privacy policy</Link>.
      </p>
    </div>
  );
}

function NotConfigured() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="font-display text-2xl font-bold">Accounts aren't enabled yet</h1>
      <p className="mt-2 text-muted">Add Supabase keys to the environment to turn on sign-in and the scouting workspace.</p>
    </div>
  );
}
