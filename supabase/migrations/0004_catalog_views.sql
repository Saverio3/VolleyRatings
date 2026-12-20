-- Repoint public catalog views at player_ratings (career rating + tier + components)
-- and player_seasons.rating (per-season). Supersedes 0002's join on the legacy `ratings` table.
drop view if exists player_catalog cascade;
drop view if exists player_season_catalog cascade;

create view player_catalog as
with latest as (
  select distinct on (ps.player_id) ps.player_id, ps.season, ps.club_id, ps.league_id,
         ps.attempts, ps.kills, ps.attack_errors, ps.blocks, ps.digs, ps.aces, ps.serve_errors, ps.receptions
  from player_seasons ps
  order by ps.player_id, ps.season desc
)
select
  p.id as player_id, p.slug as player_slug, p.full_name as name, p.position, p.nationality,
  c.slug as club_slug, c.name as club_name, c.country as club_country, c.logo_url as club_logo,
  l.slug as league_slug, l.name as league_name, l.country as league_country, l.gender as league_gender, l.strength_coefficient,
  ls.season, ls.attempts, ls.kills, ls.attack_errors, ls.blocks, ls.digs, ls.aces, ls.serve_errors, ls.receptions,
  pr.rating, pr.rating_low, pr.rating_high,
  round(100*percent_rank() over (partition by l.gender, p.position order by pr.rating))::int as percentile,
  null::numeric as potential, pr.tier as role, pr.c_passing, pr.c_digs, pr.c_setting
from players p
join player_ratings pr on pr.player_id = p.id
left join latest ls on ls.player_id = p.id
left join clubs c on c.id = coalesce(ls.club_id, p.current_club_id)
left join leagues l on l.id = coalesce(ls.league_id, c.league_id);

create view player_season_catalog as
select
  p.id as player_id, p.slug as player_slug, p.full_name as name, p.position, p.nationality,
  c.slug as club_slug, c.name as club_name, c.country as club_country, c.logo_url as club_logo,
  l.slug as league_slug, l.name as league_name, l.country as league_country, l.gender as league_gender, l.strength_coefficient,
  ps.season, ps.attempts, ps.kills, ps.attack_errors, ps.blocks, ps.digs, ps.aces, ps.serve_errors, ps.receptions,
  ps.rating, ps.rating_low, ps.rating_high,
  round(100*percent_rank() over (partition by l.gender, p.position, ps.season order by ps.rating))::int as percentile,
  null::numeric as potential, null::text as role
from players p
join player_seasons ps on ps.player_id = p.id
left join clubs c on c.id = ps.club_id
left join leagues l on l.id = ps.league_id
where ps.rating is not null;

grant select on player_catalog, player_season_catalog to anon, authenticated;
