-- Flattened read model for the public catalog. The app queries this view with
-- simple filters/sort/paging; base tables stay normalised for writes & seeding.

create or replace view player_catalog as
select
  p.id            as player_id,
  p.slug          as player_slug,
  p.full_name     as name,
  p.position,
  p.nationality,
  c.slug          as club_slug,
  c.name          as club_name,
  c.country       as club_country,
  c.logo_url      as club_logo,
  l.slug          as league_slug,
  l.name          as league_name,
  l.country       as league_country,
  l.gender        as league_gender,
  l.strength_coefficient,
  ps.season,
  ps.attempts, ps.kills, ps.attack_errors, ps.blocks,
  ps.digs, ps.aces, ps.serve_errors, ps.receptions,
  r.rating, r.rating_low, r.rating_high, r.percentile, r.potential, r.role
from players p
left join clubs c          on c.id = p.current_club_id
left join leagues l        on l.id = c.league_id
left join ratings r        on r.player_id = p.id
left join player_seasons ps on ps.player_id = p.id and ps.season = r.season;

comment on view player_catalog is 'Flattened player + club + league + rating + season for public reads.';

-- Views over RLS-free catalog tables are readable by the anon role.
grant select on player_catalog to anon, authenticated;
