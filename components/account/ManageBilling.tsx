"use client";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { openBillingPortal } from "@/lib/actions/billing";

export function ManageBilling() {
  const [busy, start] = useTransition();
  return (
    <button onClick={() => start(async () => {
      const r = await openBillingPortal();
      if (r.url) window.location.href = r.url;
      else alert(r.error === "no_customer" ? "No billing record yet." : "Billing portal unavailable.");
    })} disabled={busy} className="btn btn-ghost h-10 px-4 text-sm">
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Manage billing"}
    </button>
  );
}
