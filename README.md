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

---
Ratings are statistical estimates shown with uncertainty. VolleyRatings is independent and not
affiliated with any league or federation.
