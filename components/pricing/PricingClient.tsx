"use client";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Check, Loader2 } from "lucide-react";
import { startCheckout } from "@/lib/actions/billing";

type PlanView = {
  key: "free" | "pro" | "club";
  name: string; blurb: string; seats: number;
  priceMonthly: number | null; priceYearly: number | null;
  highlights: string[];
};

export function PricingClient({ plans, currentPlan, billingAvailable }: {
  plans: PlanView[]; currentPlan: string | null; billingAvailable: boolean;
}) {
  const t = useTranslations("pricing");
  const router = useRouter();
  const [interval, setInterval] = useState<"monthly" | "yearly">("yearly");
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();

  function choose(key: "free" | "pro" | "club") {
    if (key === "free") { router.push("/signup"); return; }
    if (currentPlan === key) { router.push("/account"); return; }
    setBusy(key);
    start(async () => {
      const r = await startCheckout(key, interval);
      if (r.url) window.location.href = r.url;
      else if (r.error === "auth") router.push("/signup");
      else { setBusy(null); alert(r.error === "billing_unavailable" ? "Billing isn't enabled yet." : "Couldn't start checkout."); }
    });
  }

  return (
    <>
      <div className="mb-10 flex items-center justify-center gap-3">
        <span className={interval === "monthly" ? "font-semibold" : "text-muted"}>{t("monthly")}</span>
        <button onClick={() => setInterval((i) => (i === "monthly" ? "yearly" : "monthly"))}
          className="relative h-7 w-12 rounded-full bg-surface2 transition-colors" aria-label="Toggle billing interval">
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-volt transition-all ${interval === "yearly" ? "left-6" : "left-1"}`} />
        </button>
        <span className={interval === "yearly" ? "font-semibold" : "text-muted"}>{t("yearly")}</span>
        <span className="chip text-volt">{t("saveBadge")}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((p) => {
          const price = interval === "monthly" ? p.priceMonthly : p.priceYearly;
          const popular = p.key === "pro";
          const isCurrent = currentPlan === p.key;
          return (
            <div key={p.key} className={`card relative flex flex-col rounded-3xl p-6 ${popular ? "ring-2 ring-volt" : ""}`}>
              {popular && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-volt px-3 py-1 text-xs font-bold text-[#06130B]">{t("mostPopular")}</span>}
              <h3 className="font-display text-xl font-bold">{p.name}</h3>
              <p className="mt-1 min-h-[40px] text-sm text-muted">{p.blurb}</p>
              <div className="mt-4 flex items-end gap-1">
                <span className="font-display text-4xl font-extrabold">£{price ?? 0}</span>
                <span className="mb-1 text-sm text-muted">{interval === "monthly" ? t("perMonth") : t("perYear")}</span>
              </div>
              <p className="mt-1 text-xs text-muted">{p.seats > 1 ? t("seatsPlural", { n: p.seats }) : t("seats", { n: p.seats })}</p>

              <button onClick={() => choose(p.key)} disabled={busy === p.key || isCurrent}
                className={`btn mt-5 h-11 w-full text-sm ${popular ? "btn-primary" : "btn-ghost"}`}>
                {busy === p.key ? <Loader2 className="h-4 w-4 animate-spin" /> :
                  isCurrent ? "Current plan" : p.key === "free" ? t("freeCta") : (currentPlan && currentPlan !== "free" ? t("manage") : t("choose"))}
              </button>

              <ul className="mt-6 space-y-2.5 text-sm">
                {p.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-volt" />
                    <span>{t(`highlights.${h}` as any)}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="mt-8 text-center text-sm text-muted">{t("trialNote")}{!billingAvailable && " · Billing activates once payment keys are configured."}</p>
    </>
  );
}
