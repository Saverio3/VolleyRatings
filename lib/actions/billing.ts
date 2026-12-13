"use server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAccount } from "@/lib/auth";
import { getPlan, TRIAL_DAYS, type PlanKey } from "@/lib/config/plans";
import { stripe, stripeConfigured } from "@/lib/stripe/server";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://volleyratings.com";

type R = { url?: string; error?: string };

export async function startCheckout(plan: Exclude<PlanKey, "free">, interval: "monthly" | "yearly"): Promise<R> {
  if (!stripeConfigured()) return { error: "billing_unavailable" };
  const account = await getAccount();
  if (!account) return { error: "auth" };

  const price = getPlan(plan).stripe[interval];
  if (!price) return { error: "no_price" };

  // reuse or create the Stripe customer
  const sb = createServerSupabase();
  const { data: profile } = await sb.from("profiles").select("stripe_customer_id").eq("id", account.id).maybeSingle();
  let customerId = (profile as any)?.stripe_customer_id as string | undefined;
  if (!customerId) {
    const customer = await stripe().customers.create({ email: account.email ?? undefined, metadata: { userId: account.id } });
    customerId = customer.id;
    await createAdminClient().from("profiles").update({ stripe_customer_id: customerId }).eq("id", account.id);
  }

  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price, quantity: 1 }],
    subscription_data: { trial_period_days: TRIAL_DAYS, metadata: { userId: account.id, plan } },
    metadata: { userId: account.id, plan },
    allow_promotion_codes: true,
    success_url: `${SITE}/dashboard?checkout=success`,
    cancel_url: `${SITE}/pricing?checkout=cancelled`,
  });
  return { url: session.url ?? undefined };
}

export async function openBillingPortal(): Promise<R> {
  if (!stripeConfigured()) return { error: "billing_unavailable" };
  const account = await getAccount();
  if (!account) return { error: "auth" };
  const sb = createServerSupabase();
  const { data: profile } = await sb.from("profiles").select("stripe_customer_id").eq("id", account.id).maybeSingle();
  const customerId = (profile as any)?.stripe_customer_id as string | undefined;
  if (!customerId) return { error: "no_customer" };
  const session = await stripe().billingPortal.sessions.create({ customer: customerId, return_url: `${SITE}/account` });
  return { url: session.url };
}
