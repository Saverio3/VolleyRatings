# VolleyRatings

Data-driven player **ratings & scouting** for volleyball — league-adjusted, uncertainty-aware
ratings for women's and men's volleyball, so agents, clubs and fans can find, compare and value
players across every league. Women's-first. Freemium (free ratings pages → paid scouting tools).

## Stack
Next.js 14 (App Router) · TypeScript · Tailwind (CSS-var theming) · Supabase (Postgres/Auth) ·
Stripe · Resend · next-intl (7 languages) · Recharts · @react-pdf/renderer.

## Getting started
```bash
cp .env.example .env.local   # fill in Supabase / Stripe / Resend keys
npm install
npm run dev
```

## Central configuration
- `lib/config/site.ts` — brand, nav, links.
- `lib/config/plans.ts` — plans, prices, limits and feature flags (single source of truth).
- `app/globals.css` + `tailwind.config.ts` — design tokens (navy base, volt-green primary).
- `messages/*.json` — one file per locale; add a language by dropping a file and listing it in `i18n/routing.ts`.

## Data
- `supabase/migrations/0001_init.sql` — schema (leagues, clubs, players, ratings, accounts, workspace).
- The rating engine (ported from the `new-paper-ideas-v2/sports-analytics` pilots) lives in `scripts/`.
- League scrapers run as GitHub Actions (open network) → Supabase. Initial seed: NCAA women's (real data).

## Build
```bash
npm run build && npm run typecheck
```

## Going live
The app renders fully from the committed NCAA seed snapshot even with **no keys** (reads fall back to
`data/seed/*.json`). To switch to the live database and enable accounts/billing:

1. **Supabase** — create a project, run the migrations in `supabase/migrations/` in order
   (`0001` → `0003`), then set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`.
2. **Seed the DB** — `npx tsx --env-file=.env.local scripts/seed.ts` (idempotent; loads the snapshot).
   Pages then read live from the `player_catalog` view.
3. **Stripe** — add secret key + the four price IDs; create a webhook to `/api/stripe/webhook`
   and set `STRIPE_WEBHOOK_SECRET`.
4. **Email** — set `RESEND_API_KEY` for the contact form.
5. **Admin** — list admin emails in `ADMIN_EMAILS` to unlock `/admin`.
6. **EU leagues** — add `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` as GitHub Actions secrets;
   run the **Scrape leagues** workflow (fill the per-site selectors in `scripts/py/scrape_eu.py`
   on first run — the build sandbox can't reach those sites).

Everything degrades gracefully: no Supabase → seed data + auth disabled; no Stripe → pricing shows
but checkout is disabled; no Resend → contact logs server-side.

---
Ratings are statistical estimates shown with uncertainty. VolleyRatings is independent and not
affiliated with any league or federation.
