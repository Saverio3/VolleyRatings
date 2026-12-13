"use server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function resolveCorrection(id: string, status: "applied" | "rejected") {
  if (!(await isAdmin())) return { ok: false, error: "forbidden" };
  await createAdminClient().from("corrections").update({ status, reviewed_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/admin");
  return { ok: true };
}
