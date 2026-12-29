begin;
-- Onboarding progress for signed-in members and explicit completion guards.
-- Completion stays in passport.member_preferences.completed_at (null = not
-- complete); this migration only adds the resumable step and backfills
-- already-completed members without reclassifying incomplete accounts.

alter table passport.member_preferences
 add column onboarding_step text
 check(onboarding_step is null or onboarding_step in
  ('welcome','neighbourhood','tastes','personalize','nominate','account','reveal','invite','launch','complete'));

update passport.member_preferences set onboarding_step='complete'
 where completed_at is not null and onboarding_step is null;

create or replace function passport.onboarding_state(a uuid) returns jsonb
language sql security definer set search_path=pg_catalog,passport as $$
select case when not exists(select from members where id=a) then
 jsonb_build_object('actor',a,'member',false,'completed',false,'gold',false,'marketing',false,'verified',0,'referrals',0,
  'areas','[]'::jsonb,'tastes','[]'::jsonb,'dining','[]'::jsonb,'dietary','[]'::jsonb,'nominations','[]'::jsonb,'visits','[]'::jsonb,
  'venues',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'name',l.name,'area',ar.name,'city',ar.city,'photo',l.photo_key,'code',q.code) order by l.name)
   from locations l join areas ar on ar.id=l.area_id
   left join placements pl on pl.location_id=l.id and pl.is_default and pl.disabled_at is null
   left join qr_links q on q.placement_id=pl.id and q.revoked_at is null
   where l.status='active' and l.approved_at is not null),'[]'),
  'launch',coalesce((select jsonb_agg(jsonb_build_object('name',ar.name,'city',ar.city,'status',case
    when exists(select from locations l where l.area_id=ar.id and l.status='active' and l.approved_at is not null) then 'live'
    when exists(select from locations l where l.area_id=ar.id) then 'recruiting' else 'coming_soon' end) order by ar.city,ar.name)
   from areas ar),'[]'))
 else (
  select jsonb_build_object(
   'actor',a,'member',true,'serial',mt.waitlist_no,'memberNo',p.member_no,'issued',p.issued_at,
   'firstName',pr.display_name,'completed',mp.completed_at is not null,'step',mp.onboarding_step,
   'gold',exists(select from gold_members g where g.member_id=a),
   'welcome',ws.issued_at,'primary',pa.name,
   'areas',coalesce((select jsonb_agg(ar.name order by (ar.id is not distinct from mp.primary_area) desc, ar.name)
    from member_areas ma join areas ar on ar.id=ma.area_id where ma.member_id=a),'[]'),
   'tastes',coalesce((select jsonb_agg(mi.slug order by mi.slug) from member_interests mi join interests i using(slug)
    where mi.member_id=a and i.category<>'diet'),'[]'),
   'dining',to_jsonb(coalesce(mp.dining,'{}'::text[])),
   'dietary',to_jsonb(coalesce(mp.dietary,'{}'::text[])),
   'budget',mp.budget,
   'marketing',coalesce((select c.granted from consents c where c.user_id=a and c.purpose='marketing'
    order by c.recorded_at desc,c.id desc limit 1),false),
   'nominations',coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'name',n.name,'area',n.area,'comment',n.comment,'status',n.status,'created',n.created_at)
    order by n.created_at desc) from restaurant_nominations n where n.member_id=a),'[]'),
   'verified',(select count(*) from visits v where v.member_id=a and v.reversed_at is null),
   'visits',coalesce((select jsonb_agg(jsonb_build_object('id',x.request_id,'name',x.restaurant_name,'area',x.neighborhood,'date',x.local_date,'cycle',x.cycle_no)
    order by x.confirmed_at desc) from (select v.* from visits v where v.member_id=a and v.reversed_at is null order by v.confirmed_at desc limit 24) x),'[]'),
   'referrals',(select count(*) from referrals r where r.inviter=a),
   'venues',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'name',l.name,'area',ar.name,'city',ar.city,'photo',l.photo_key,'code',q.code) order by l.name)
    from locations l join areas ar on ar.id=l.area_id
    left join placements pl on pl.location_id=l.id and pl.is_default and pl.disabled_at is null
    left join qr_links q on q.placement_id=pl.id and q.revoked_at is null
    where l.status='active' and l.approved_at is not null),'[]'),
   'launch',coalesce((select jsonb_agg(jsonb_build_object('name',ar.name,'city',ar.city,'status',case
     when exists(select from locations l where l.area_id=ar.id and l.status='active' and l.approved_at is not null) then 'live'
     when exists(select from locations l where l.area_id=ar.id) then 'recruiting' else 'coming_soon' end) order by ar.city,ar.name)
    from areas ar),'[]'))
  from members mt
  left join profiles pr on pr.id=mt.id
  left join passports p on p.member_id=mt.id
  left join passport_welcome_stamps ws on ws.member_id=mt.id
  left join member_preferences mp on mp.member_id=mt.id
  left join areas pa on pa.id=mp.primary_area
  where mt.id=a
 )
 end
$$;
revoke all on function passport.onboarding_state(uuid) from public;

create or replace function api.onboarding(op text,payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=pg_catalog,passport as $$
declare a uuid; m members; v_invite text; v_first text; v_names text[]; v_tastes text[]; v_dining text[]; v_dietary text[];
 v_budget text; v_primary uuid; v_on boolean; v_prior boolean; v_tok text; v_list jsonb; v_item jsonb; v_i int;
 v_name text; v_seen text[];
begin
 if op is null or op not in('state','complete','progress','preferences','nominations','consent','invite')
 or payload is null or jsonb_typeof(payload) is distinct from 'object' or octet_length(payload::text)>4096 then raise exception 'invalid'; end if;

 if op='progress' then
  if jsonb_typeof(payload->'step') is distinct from 'string'
  or payload->>'step' not in('welcome','neighbourhood','tastes','personalize','nominate','account','reveal','invite','launch') then raise exception 'invalid'; end if;
 end if;

 if op='complete' then
  if not payload ? 'areas' or jsonb_typeof(payload->'areas') is distinct from 'array' or jsonb_array_length(payload->'areas')=0 then raise exception 'invalid'; end if;
  if nullif(payload->>'invite','') is not null then
   v_invite:=payload->>'invite';
   if v_invite !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' then raise exception 'invalid'; end if;
  end if;
  if payload ? 'firstName' then
   v_first:=btrim(coalesce(payload->>'firstName',''));
   if length(v_first)>60 or v_first ~ '[[:cntrl:]]' then raise exception 'invalid'; end if;
  end if;
  if payload ? 'marketing' and jsonb_typeof(payload->'marketing') is distinct from 'boolean' then raise exception 'invalid'; end if;
 end if;

 if op in('complete','preferences') then
  if payload ? 'areas' then
   if jsonb_typeof(payload->'areas') is distinct from 'array' or jsonb_array_length(payload->'areas')>6 then raise exception 'invalid'; end if;
   if exists(select from jsonb_array_elements(payload->'areas') e where jsonb_typeof(e) is distinct from 'string') then raise exception 'invalid'; end if;
   v_names:=array(select jsonb_array_elements_text(payload->'areas'));
   if exists(select from unnest(v_names) x where length(x)>80)
   or (select count(distinct x) from unnest(v_names) x)<>cardinality(v_names)
   or exists(select from unnest(v_names) x where not exists(select from areas ar where ar.name=x)) then raise exception 'invalid'; end if;
  end if;
  if payload ? 'tastes' then
   if jsonb_typeof(payload->'tastes') is distinct from 'array' or jsonb_array_length(payload->'tastes')>40 then raise exception 'invalid'; end if;
   if exists(select from jsonb_array_elements(payload->'tastes') e where jsonb_typeof(e) is distinct from 'string') then raise exception 'invalid'; end if;
   v_tastes:=array(select jsonb_array_elements_text(payload->'tastes'));
   if exists(select from unnest(v_tastes) x where not exists(select from interests i where i.slug=x and i.category<>'diet')) then raise exception 'invalid'; end if;
  end if;
  if payload ? 'dining' then
   if jsonb_typeof(payload->'dining') is distinct from 'array' or jsonb_array_length(payload->'dining')>7 then raise exception 'invalid'; end if;
   if exists(select from jsonb_array_elements(payload->'dining') e where jsonb_typeof(e) is distinct from 'string') then raise exception 'invalid'; end if;
   v_dining:=array(select jsonb_array_elements_text(payload->'dining'));
   if not(v_dining <@ array['casual','date','family','brunch','lunch','quick','special']) then raise exception 'invalid'; end if;
  end if;
  if payload ? 'dietary' then
   if jsonb_typeof(payload->'dietary') is distinct from 'array' or jsonb_array_length(payload->'dietary')>5 then raise exception 'invalid'; end if;
   if exists(select from jsonb_array_elements(payload->'dietary') e where jsonb_typeof(e) is distinct from 'string') then raise exception 'invalid'; end if;
   v_dietary:=array(select jsonb_array_elements_text(payload->'dietary'));
   if not(v_dietary <@ array['vegetarian','vegan','halal','gluten_free','dairy_free']) then raise exception 'invalid'; end if;
  end if;
  if payload ? 'budget' then
   v_budget:=nullif(btrim(coalesce(payload->>'budget','')),'');
   if v_budget is not null and v_budget not in('budget','moderate','upscale') then raise exception 'invalid'; end if;
  end if;
 end if;

 if op='nominations' or (op='complete' and payload ? 'nominations') then
  v_list:=coalesce(payload->'nominations','[]'::jsonb);
  if jsonb_typeof(v_list) is distinct from 'array' or jsonb_array_length(v_list)>3 then raise exception 'invalid'; end if;
  for v_i in 0..jsonb_array_length(v_list)-1 loop
   v_item:=v_list->v_i;
   if jsonb_typeof(v_item) is distinct from 'object' or jsonb_typeof(v_item->'name') is distinct from 'string' then raise exception 'invalid'; end if;
   if v_item ? 'area' and jsonb_typeof(v_item->'area') not in('string','null') then raise exception 'invalid'; end if;
   if v_item ? 'comment' and jsonb_typeof(v_item->'comment') not in('string','null') then raise exception 'invalid'; end if;
   v_name:=btrim(v_item->>'name');
   if v_name='' or length(v_name)>80 or v_name ~ '[[:cntrl:]]' then raise exception 'invalid'; end if;
   if coalesce(v_item->>'area','') ~ '[[:cntrl:]]' or length(coalesce(v_item->>'area',''))>80 then raise exception 'invalid'; end if;
   if length(coalesce(v_item->>'comment',''))>300 then raise exception 'invalid'; end if;
  end loop;
 end if;

 if op='consent' and (not payload ? 'marketing' or jsonb_typeof(payload->'marketing') is distinct from 'boolean') then raise exception 'invalid'; end if;

 if op='complete' then a:=api.identity(true,v_invite); else a:=api.identity(false,null); end if;
 if a is null then raise exception 'denied'; end if;
 select * into m from members where id=a for update;
 if m.id is not null and m.suspended_at is not null then raise exception 'denied'; end if;
 if op in('preferences','nominations','consent','invite','progress') and m.id is null then raise exception 'denied'; end if;

 if op='state' then return passport.onboarding_state(a); end if;

 if op='progress' then
  -- Progress never completes onboarding and never rewrites the completion step.
  if not exists(select 1 from member_preferences where member_id=a and completed_at is not null) then
   insert into member_preferences(member_id) values(a) on conflict(member_id) do nothing;
   update member_preferences set onboarding_step=payload->>'step',updated_at=now() where member_id=a;
  end if;
  return passport.onboarding_state(a);
 end if;

 if op='invite' then
  perform from campaign where closed_at is null for share;
  if not found then raise exception 'closed'; end if;
  v_tok:=gen_random_uuid()::text;
  insert into invitations(inviter,code_digest,expires_at) values(a,encode(sha256(convert_to(v_tok,'UTF8')),'hex'),now()+interval '30 days');
  return passport.onboarding_state(a)||jsonb_build_object('invite',v_tok);
 end if;

 if op='complete' then
  if coalesce(v_first,'')='' and coalesce((select display_name from profiles where id=a),'')='' then raise exception 'invalid'; end if;
  if coalesce(v_first,'')<>'' then update profiles set display_name=v_first where id=a; end if;
  insert into member_preferences(member_id) values(a) on conflict(member_id) do nothing;
  perform passport.issue_passport(a);
 end if;

 if op in('complete','preferences') then
  if payload ? 'areas' then
   delete from member_areas where member_id=a;
   insert into member_areas(member_id,area_id) select a,ar.id from areas ar where ar.name=any(v_names) on conflict do nothing;
   select ar.id into v_primary from areas ar where ar.name=v_names[1];
  end if;
  if payload ? 'tastes' then
   delete from member_interests where member_id=a and slug in(select slug from interests where category<>'diet');
   insert into member_interests(member_id,slug) select a,i.slug from interests i where i.category<>'diet' and i.slug=any(v_tastes) on conflict do nothing;
  end if;
  insert into member_preferences(member_id) values(a) on conflict(member_id) do nothing;
  update member_preferences set
   primary_area=case when payload ? 'areas' then v_primary else primary_area end,
   dining=case when payload ? 'dining' then coalesce(v_dining,'{}') else dining end,
   dietary=case when payload ? 'dietary' then coalesce(v_dietary,'{}') else dietary end,
   budget=case when payload ? 'budget' then v_budget else budget end,
   completed_at=case when op='complete' then coalesce(completed_at,now()) else completed_at end,
   onboarding_step=case when op='complete' then 'complete' else onboarding_step end,
   updated_at=now()
  where member_id=a;
  if op='complete' and not exists(select 1 from member_areas where member_id=a) then raise exception 'invalid'; end if;
 end if;

 if op='nominations' or (op='complete' and payload ? 'nominations') then
  delete from restaurant_nominations rn where rn.member_id=a
   and not exists(select 1 from jsonb_array_elements(v_list) e where lower(btrim(e->>'name'))=lower(rn.name));
  v_seen:='{}';
  for v_i in 0..jsonb_array_length(v_list)-1 loop
   v_item:=v_list->v_i;
   v_name:=btrim(v_item->>'name');
   if lower(v_name)=any(v_seen) then continue; end if;
   v_seen:=v_seen||lower(v_name);
   update restaurant_nominations set area=nullif(btrim(coalesce(v_item->>'area','')),''),comment=nullif(btrim(coalesce(v_item->>'comment','')),'')
    where member_id=a and lower(name)=lower(v_name);
   if not found then
    insert into restaurant_nominations(member_id,name,area,comment)
    values(a,v_name,nullif(btrim(coalesce(v_item->>'area','')),''),nullif(btrim(coalesce(v_item->>'comment','')),''));
   end if;
  end loop;
 end if;

 if op='consent' or (op='complete' and payload ? 'marketing') then
  v_on:=(payload->>'marketing')::boolean;
  select c.granted into v_prior from consents c where c.user_id=a and c.purpose='marketing' order by c.recorded_at desc,c.id desc limit 1;
  if v_on is distinct from coalesce(v_prior,false) then
   insert into consents(user_id,purpose,version,granted) values(a,'marketing','1',v_on);
  end if;
 end if;

 return passport.onboarding_state(a);
end $$;
revoke all on function api.onboarding(text,jsonb) from public;
grant execute on function api.onboarding(text,jsonb) to authenticated;
commit;
