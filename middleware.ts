import { type NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

export default async function middleware(req: NextRequest) {
  // 1) locale routing
  const res = intl(req);

  // 2) refresh the Supabase session (no-op when env isn't set) and sync cookies
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          getAll: () => req.cookies.getAll(),
          setAll: (cookies: { name: string; value: string; options?: Record<string, unknown> }[]) =>
            cookies.forEach(({ name, value, options }) => res.cookies.set(name, value, options as any)),
        },
      }
    );
    await supabase.auth.getUser();
  }

  return res;
}

export const config = {
  matcher: ["/((?!api|auth|_next|_vercel|.*\\..*).*)"],
};
