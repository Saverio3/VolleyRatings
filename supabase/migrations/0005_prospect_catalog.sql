-- CollegeToPro prospects, exposed to the app via a view (bypasses ncaa_prospect RLS,
-- same pattern as player_catalog). Also adds the FK for referential integrity.
alter table ncaa_prospect
  add constraint if not exists ncaa_prospect_player_fk foreign key (player_id) references players(id) on delete cascade;

create or replace view prospect_catalog as
select p.slug as player_slug, p.full_name as name, p.nationality,
       pr.position, pr.current_rating, pr.p_pro, pr.p_top, pr.pro_outlook,
       pr.tier, pr.last_college_year, pr.similar
from ncaa_prospect pr
join players p on p.id = pr.player_id;

grant select on prospect_catalog to anon, authenticated;
