import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlan } from "@/lib/config/plans";
import { currentPeriod } from "@/lib/usage";
import type { Account } from "@/lib/auth";

/** Enforce the monthly PDF export quota and report whether branding is allowed. */
export async function gatePdfExport(account: Account): Promise<{ ok: boolean; branded: boolean; error?: string }> {
  const plan = getPlan(account.plan);
  const limit = plan.limits.pdfExportsPerMonth;
  const branded = plan.features.brandedReports;
  if (limit === 0) return { ok: false, branded, error: "upgrade" };
  if (limit === -1) return { ok: true, branded };

  const db = createAdminClient();
  const period = currentPeriod();
  const { data } = await db.from("usage_counters").select("pdf_exports").eq("user_id", account.id).eq("period", period).maybeSingle();
  const used = (data as any)?.pdf_exports ?? 0;
  if (used >= limit) return { ok: false, branded, error: "limit" };
  await db.from("usage_counters").upsert({ user_id: account.id, period, pdf_exports: used + 1 }, { onConflict: "user_id,period" });
  return { ok: true, branded };
}
