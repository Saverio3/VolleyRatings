import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe/server";
import { planFromPrice } from "@/lib/stripe/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = req.headers.get("stripe-signature");
  if (!secret || !sig) return new NextResponse("Webhook not configured", { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), sig, secret);
  } catch (err: any) {
    return new NextResponse(`Invalid signature: ${err.message}`, { status: 400 });
  }

  const db = createAdminClient();

  async function applySubscription(sub: Stripe.Subscription, userIdHint?: string) {
    const priceId = sub.items.data[0]?.price?.id;
    const plan = planFromPrice(priceId) ?? "free";
    const status = sub.status; // trialing | active | past_due | canceled | ...
    const renews = (sub as any).current_period_end ? new Date((sub as any).current_period_end * 1000).toISOString() : null;
    const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
    const userId = userIdHint ?? (sub.metadata?.userId as string | undefined);

    const patch = {
      plan: status === "canceled" || status === "unpaid" ? "free" : plan,
      plan_status: status,
      plan_renews_at: renews,
      stripe_customer_id: customerId,
    };
    if (userId) await db.from("profiles").update(patch).eq("id", userId);
    else await db.from("profiles").update(patch).eq("stripe_customer_id", customerId);
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.subscription) {
        const sub = await stripe().subscriptions.retrieve(session.subscription as string);
        await applySubscription(sub, session.metadata?.userId ?? undefined);
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      await applySubscription(event.data.object as Stripe.Subscription);
      break;
    }
    default:
      break;
  }

  return NextResponse.json({ received: true });
}
