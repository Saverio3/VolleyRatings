-- VolleyRatings — initial schema.
-- Public data (leagues, clubs, players, ratings) is world-readable; user data is RLS-locked.

create extension if not exists "pgcrypto";

-- ─── Reference data ───────────────────────────────────────────────
create table if not exists leagues (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  country text not null,
  gender text not null check (gender in ('women','men')),
  tier int not null default 1,
  strength_coefficient numeric not null default 1.0, -- cross-league "exchange rate"
  logo_url text,
  created_at timestamptz not null default now()
);

create table if not exists clubs (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  league_id uuid references leagues(id) on delete set null,
  country text,
  logo_url text,
  created_at timestamptz not null default now()
);

create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  full_name text not null,
  dob date,
  height_cm int,
  position text check (position in ('OH','OPP','MB','S','L','DS')),
  nationality text,
  languages text[] default '{}',
  photo_url text,
  current_club_id uuid references clubs(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists players_name_idx on players using gin (to_tsvector('simple', full_name));
create index if not exists players_club_idx on players(current_club_id);

create table if not exists player_seasons (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  league_id uuid references leagues(id) on delete set null,
  club_id uuid references clubs(id) on delete set null,
  season text not null,
  attempts int default 0, kills int default 0, attack_errors int default 0,
  blocks int default 0, digs int default 0, aces int default 0,
  serve_errors int default 0, receptions int default 0, reception_pos int default 0,
  sets_played int default 0, points numeric default 0,
  created_at timestamptz not null default now(),
  unique (player_id, league_id, season)
);
create index if not exists player_seasons_player_idx on player_seasons(player_id);

-- Our computed outputs
create table if not exists ratings (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  season text not null,
  rating numeric not null,            -- 0–100 league-adjusted
  rating_low numeric, rating_high numeric, -- uncertainty band
  potential numeric,                  -- projected trajectory
  percentile int,                     -- vs position peers
  role text,                          -- style/role classification
  method_version text not null default 'v1',
  computed_at timestamptz not null default now(),
  unique (player_id, season)
);
create index if not exists ratings_season_idx on ratings(season, rating desc);

-- Salary = sourced only (never our own claim)
create table if not exists salaries (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  season text,
  amount_eur int,
  source_name text not null,
  source_url text not null,
  note text,
  created_at timestamptz not null default now()
);
create table if not exists league_salary_bands (
  league_id uuid references leagues(id) on delete cascade,
  position text,
  low_eur int, high_eur int,
  source_url text,
  primary key (league_id, position)
);

-- ─── Accounts ─────────────────────────────────────────────────────
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  locale text default 'en',
  plan text not null default 'free' check (plan in ('free','pro','club')),
  affiliated_club_id uuid references clubs(id) on delete set null, -- "which team are you from"
  team_id uuid,                        -- org (club tier), set below
  stripe_customer_id text,
  plan_status text default 'active',
  plan_renews_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists teams ( -- org account for Club tier (multi-seat)
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  club_id uuid references clubs(id) on delete set null,
  logo_url text,                       -- uploaded for branded PDFs
  plan text not null default 'club',
  created_at timestamptz not null default now()
);
create table if not exists team_members (
  team_id uuid references teams(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  created_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

-- ─── User workspace ───────────────────────────────────────────────
create table if not exists shortlists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  team_id uuid references teams(id) on delete cascade,
  name text not null default 'My shortlist',
  shared boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists shortlist_players (
  shortlist_id uuid references shortlists(id) on delete cascade,
  player_id uuid references players(id) on delete cascade,
  note text,
  added_at timestamptz not null default now(),
  primary key (shortlist_id, player_id)
);
create table if not exists saved_searches (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  query jsonb not null,
  alert boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists shadow_teams (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  team_id uuid references teams(id) on delete cascade,
  name text not null default 'Shadow team',
  formation text default '5-1',
  slots jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create table if not exists scout_notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  player_id uuid not null references players(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Data-correction reports → admin review queue
create table if not exists corrections (
  id uuid primary key default gen_random_uuid(),
  player_id uuid references players(id) on delete set null,
  field text,
  suggested_value text,
  message text,
  reporter_email text,
  status text not null default 'open' check (status in ('open','applied','rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- Monthly usage counters (enforce plan limits)
create table if not exists usage_counters (
  user_id uuid references auth.users(id) on delete cascade,
  period text not null, -- 'YYYY-MM'
  pdf_exports int not null default 0,
  ai_searches int not null default 0,
  primary key (user_id, period)
);

-- profiles.team_id FK (added after teams exists)
alter table profiles drop constraint if exists profiles_team_fk;
alter table profiles add constraint profiles_team_fk foreign key (team_id) references teams(id) on delete set null;

-- ─── Row Level Security ───────────────────────────────────────────
alter table profiles enable row level security;
alter table shortlists enable row level security;
alter table shortlist_players enable row level security;
alter table saved_searches enable row level security;
alter table shadow_teams enable row level security;
alter table scout_notes enable row level security;
alter table notifications enable row level security;
alter table teams enable row level security;
alter table team_members enable row level security;

create policy "own profile" on profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own shortlists" on shortlists for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own saved_searches" on saved_searches for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own shadow_teams" on shadow_teams for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own scout_notes" on scout_notes for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "own notifications" on notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own shortlist_players" on shortlist_players for all
  using (exists (select 1 from shortlists s where s.id = shortlist_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from shortlists s where s.id = shortlist_id and s.owner_id = auth.uid()));
create policy "team read" on teams for select using (auth.uid() = owner_id or exists (select 1 from team_members m where m.team_id = id and m.user_id = auth.uid()));
create policy "team manage" on teams for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "member read" on team_members for select using (user_id = auth.uid() or exists (select 1 from teams t where t.id = team_id and t.owner_id = auth.uid()));

-- Anonymous may file a correction; only service role reads/updates them.
alter table corrections enable row level security;
create policy "anyone can report" on corrections for insert with check (true);

-- Public read for reference/ratings data is granted to the anon role at the API layer
-- (these tables are not RLS-enabled, so they're readable via the anon key by default).
