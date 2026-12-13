import "server-only";
import Stripe from "stripe";

export const stripeConfigured = () => !!process.env.STRIPE_SECRET_KEY;

let _stripe: Stripe | null = null;
export function stripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  if (!_stripe) _stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2025-02-24.acacia" as any });
  return _stripe;
}

/** Map a Stripe price id back to our plan key (for the webhook). */
export function planFromPrice(priceId: string | null | undefined): "pro" | "club" | null {
  if (!priceId) return null;
  const { STRIPE_PRICE_PRO_MONTHLY, STRIPE_PRICE_PRO_YEARLY, STRIPE_PRICE_CLUB_MONTHLY, STRIPE_PRICE_CLUB_YEARLY } = process.env;
  if (priceId === STRIPE_PRICE_PRO_MONTHLY || priceId === STRIPE_PRICE_PRO_YEARLY) return "pro";
  if (priceId === STRIPE_PRICE_CLUB_MONTHLY || priceId === STRIPE_PRICE_CLUB_YEARLY) return "club";
  return null;
}
