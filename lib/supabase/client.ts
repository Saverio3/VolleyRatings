"use client";
import { createBrowserClient } from "@supabase/ssr";

/** Supabase client for client components (auth, realtime, user writes under RLS). */
export function createBrowserSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
