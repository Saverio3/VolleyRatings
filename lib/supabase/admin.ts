import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client — full access, server only. Used by seeding, scrapers,
 * webhooks and admin actions. NEVER import this into a client component.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase service-role env vars are not set.");
  return createClient(url, key, { auth: { persistSession: false } });
}
