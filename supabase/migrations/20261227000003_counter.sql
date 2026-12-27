begin;
-- Session identity is supplied by the verified Clerk integration only.
create function api.identity(join_diner boolean, invite text default null) returns uuid
language plpgsql security definer set search_path=pg_catalog,passport as $$
declare a uuid; i invitations; j jsonb:=auth.jwt();
begin
 if j->>'role' is distinct from 'authenticated' or nullif(j->>'sid','') is null
 or nullif(j->>'sub','') is null or j->>'verified' is distinct from 'true' then raise exception 'denied'; end if;
 insert into profiles(issuer,clerk_subject) values(j->>'iss',j->>'sub') on conflict do nothing;
 a:=actor();
 if a is null then raise exception 'denied'; end if;
 if join_diner then
  insert into members(id) values(a) on conflict do nothing;
  if found then
   insert into consents(user_id,purpose,version,granted) values(a,'terms','1',true);
   insert into events(kind,dedupe_key,member_id) values('signup_verified',a,a);
   perform from campaign where closed_at is null for share;
   if found and invite is not null then
    select * into i from invitations where code_digest=encode(sha256(convert_to(invite,'UTF8')),'hex')
    and inviter<>a and revoked_at is null and (expires_at is null or expires_at>clock_timestamp())
    and inviter in(select id from members where suspended_at is null) for share;
    if found then
     insert into referrals(invitee,inviter,invitation_id) values(a,i.inviter,i.id);
     insert into events(kind,dedupe_key,member_id) values('referral_qualified',a,a),('founding_granted',a,a),('founding_granted',i.inviter,i.inviter) on conflict do nothing;
    end if;
   end if;
  end if;
 end if;
 return a;
end $$;

create function passport.retention(loc uuid, first_day date, last_day date, days int)
returns jsonb language sql stable set search_path=pg_catalog,passport as $$
 with firsts as (
  select member_id,min(local_date) as first_visit from visits
  where location_id=loc and reversed_at is null group by member_id
 ), cohort as (
  select *,first_visit+days<last_day as mature
  from firsts where first_visit>=first_day and first_visit<last_day
 )
 select jsonb_build_object('eligible',count(*) filter(where mature),
 'excluded',count(*) filter(where not mature),
 'returned',count(*) filter(where mature and exists(select from visits v
  where v.member_id=c.member_id and v.location_id=loc and v.reversed_at is null
  and v.local_date between c.first_visit+1 and c.first_visit+days)))
 from cohort c
$$;
revoke all on function passport.retention(uuid,date,date,int) from public;

create function api.counter(op text, loc uuid, arg text default '', detail text default '') returns jsonb
language plpgsql security definer set search_path=pg_catalog,passport as $$
declare a uuid:=actor(); m uuid:=a; l locations; r requests; c cycles; e enrollments; w rewards; p programs; v visits; u rules;
 t timestamptz; token text; staff text; admin boolean; spent boolean; n int; extra jsonb:='{}'; day0 date;
begin
 if a is null or length(arg)>256 or length(detail)>300 or exists(select from members where id=a and suspended_at is not null) then raise exception 'denied'; end if;
 select * into strict l from locations where id=loc and approved_at is not null and status='active' for share;
 select * into strict p from programs where location_id=loc for share;
 select role into staff from location_roles where location_id=loc and user_id=a and revoked_at is null for share;
 perform from operators where user_id=a and revoked_at is null for share;
 admin:=found;
 if op in ('queue','view','approve','reject','scan') and staff is null then raise exception 'denied'; end if;
 if op='report' then
  if staff is distinct from 'owner' then raise exception 'denied'; end if;
  day0:=(now() at time zone 'America/Toronto')::date - case when arg='7' then 6 else 29 end;
  t:=day0::timestamp at time zone 'America/Toronto';
  return (select jsonb_build_object('visits',count(*),'diners',count(distinct member_id),
  'retention',retention(loc,day0,(now() at time zone 'America/Toronto')::date,7),
  'retention30',retention(loc,day0-30,(now() at time zone 'America/Toronto')::date,30),
  'repeat',(select count(*) from (select member_id from visits where location_id=loc and confirmed_at>=t and reversed_at is null group by member_id having count(*)>=2) returning_diners),
  'issued',(select count(*) from rewards where location_id=loc and issued_at>=t and revoked_at is null),
  'used',(select count(*) from redemptions where location_id=loc and redeemed_at>=t),
  'today',count(*) filter(where local_date=(now() at time zone 'America/Toronto')::date))
  from visits where location_id=loc and confirmed_at>=t and reversed_at is null);
 elsif op='queue' then
  return jsonb_build_object('queue',coalesce((select jsonb_agg(jsonb_build_object('id',id,'ref',match_ref,'purpose',purpose,'expires',expires_at) order by created_at)
   from requests where location_id=loc and status='pending' and expires_at>clock_timestamp()),'[]'));
 elsif op in ('review','reverse') then
  if not admin then raise exception 'denied'; end if;
  if op='review' then return jsonb_build_object('history', (select jsonb_agg(jsonb_build_object('id',request_id,'date',local_date,'reversed',reversed_at) order by confirmed_at desc) from visits where location_id=loc)); end if;
 end if;
 if op in ('scan','view','approve','reject','reverse') then
  select * into strict r from requests where location_id=loc and case when op='scan' then token_digest=encode(sha256(convert_to(arg,'UTF8')),'hex') else id::text=arg end;
  m:=r.member_id;
 elsif op not in ('card','enroll','visit','redeem','cancel','save','invite') then raise exception 'invalid'; end if;
 perform from members where id=m and suspended_at is null for share;
 if not found then raise exception 'denied'; end if;
 if op='invite' then
  perform from campaign where closed_at is null for share;
  if not found then raise exception 'closed'; end if;
  token:=gen_random_uuid()::text;
  insert into invitations(inviter,code_digest,expires_at) values(a,encode(sha256(convert_to(token,'UTF8')),'hex'),now()+interval '30 days');
  return jsonb_build_object('invite',token);
 end if;
 if op='save' then
  if arg='yes' then insert into favorites values(a,loc) on conflict do nothing;
  else delete from favorites where member_id=a and location_id=loc; end if;
 end if;
 select * into strict u from rules where location_id=loc and published_at is not null and retired_at is null;
 if op='enroll' then
  if p.paused or arg is distinct from u.version::text then raise exception 'terms'; end if;
  insert into enrollments(member_id,location_id,accepted_version) values(a,loc,u.version) on conflict do nothing;
  if found then insert into events(kind,dedupe_key,member_id,location_id) values('loyalty_enrolled',a::text||loc,a,loc); end if;
 end if;
 select * into e from enrollments where member_id=m and location_id=loc for update;
 if r.id is not null then select * into strict r from requests where id=r.id for update; end if;
 select * into c from cycles where member_id=m and location_id=loc and completed_at is null for update;
 if c.version is not null then select * into strict u from rules where location_id=loc and version=c.version;
 elsif op='enroll' then update enrollments set accepted_version=u.version,accepted_at=now() where member_id=m and location_id=loc returning * into e; end if;
 if op='reverse' then
  if nullif(trim(detail),'') is null then raise exception 'reason'; end if;
  update visits set reversed_at=clock_timestamp() where request_id=r.id and reversed_at is null returning * into strict v;
  insert into stamp_ledger(visit_id,delta,actor,reason) values(r.id,-1,a,detail);
  select * into w from rewards where member_id=m and location_id=loc and cycle_no=v.cycle_no for update;
  spent:=exists(select from redemptions where reward_id=w.id);
  if w.id is not null then
   update enrollments set held=true where member_id=m and location_id=loc;
   if not spent then update rewards set revoked_at=now() where id=w.id; end if;
  end if;
  insert into audit_log(location_id,actor,action,subject,reason,needs_review) values(loc,a,op,r.id,detail,w.id is not null);
  insert into events(kind,dedupe_key,member_id,location_id) values('visit_reversed',r.id,m,loc);
  return jsonb_build_object('spent',spent);
 end if;
 if op='redeem' or r.reward_id is not null then
  select * into strict w from rewards where member_id=m and location_id=loc and id=coalesce(r.reward_id,arg::uuid) for update;
  select ru.* into strict u from rules ru join cycles cy using(location_id,version) where cy.member_id=m and cy.location_id=loc and cy.cycle_no=w.cycle_no;
 end if;
 t:=clock_timestamp();
 if op in ('visit','redeem','approve') and (r.id is null or r.status='pending' and r.expires_at>t) then
  if e.member_id is null then raise exception 'terms'; end if;
  if w.id is not null then
   if w.expires_at<=t or w.revoked_at is not null or exists(select from redemptions where reward_id=w.id) then raise exception 'used'; end if;
  elsif e.held or e.accepted_version<>u.version or (c.version is null and (p.paused or u.starts_at>t or u.ends_at<=t)) then raise exception 'terms'; end if;
 end if;
 if op in ('visit','redeem') then
  update requests set status=case when expires_at<=t then 'expired' else 'cancelled' end where member_id=m and location_id=loc and status='pending' and purpose=op;
  token:=gen_random_uuid()::text;
  loop
   begin
    insert into requests(member_id,location_id,purpose,reward_id,token_digest,match_ref,created_at,expires_at)
    values(m,loc,op,w.id,encode(sha256(convert_to(token,'UTF8')),'hex'),upper(left(gen_random_uuid()::text,6)),t,t+make_interval(secs=>p.token_seconds)) returning * into r;
    exit;
   exception when unique_violation then if not exists(select from requests where location_id=loc and status='pending') then raise; end if;
   end;
  end loop;
  insert into events(kind,dedupe_key,member_id,location_id) values(op||'_requested',r.id,m,loc);
  extra:=jsonb_build_object('token',token);
 elsif op='cancel' then
  update requests set status='cancelled' where id::text=arg and member_id=a and location_id=loc and status='pending';
 elsif op in ('scan','view','approve','reject') then
  if r.status='pending' then
   if r.expires_at<=t then update requests set status='expired' where id=r.id returning * into r;
   elsif op in ('view','scan') then
    update requests set viewed_at=coalesce(viewed_at,t),viewed_by=coalesce(viewed_by,a) where id=r.id returning * into r;
    insert into events(kind,dedupe_key,member_id,location_id) values('staff_viewed',r.id,m,loc) on conflict do nothing;
   else
    if r.viewed_at is null then raise exception 'view'; end if;
    if op='approve' and r.purpose='visit' and exists(select from visits where member_id=m and location_id=loc and reversed_at is null and confirmed_at>t-make_interval(secs=>p.repeat_warning_seconds)) then
     if staff<>'owner' or nullif(trim(detail),'') is null then raise exception 'repeat'; end if;
    end if;
    update requests set status=case when op='approve' then 'approved' else 'rejected' end,decided_by=a,decided_at=t,override_reason=nullif(detail,'') where id=r.id returning * into r;
    if op='approve' and r.purpose='visit' then
     if c.version is null then
      insert into cycles(member_id,location_id,cycle_no,version) select m,loc,coalesce(max(cycle_no),0)+1,u.version from cycles where member_id=m and location_id=loc returning * into c;
     end if;
     insert into visits(request_id,member_id,location_id,cycle_no,confirmed_at,brand_id,motif,rule_version,restaurant_name,neighborhood,local_date)
      select r.id,m,loc,c.cycle_no,t,l.brand_id,l.motif,u.version,l.name,name,(t at time zone 'America/Toronto')::date from areas where id=l.area_id;
     insert into stamp_ledger(visit_id,delta,actor) values(r.id,1,a);
     insert into events(kind,dedupe_key,member_id,location_id) values('visit_confirmed',r.id,m,loc);
     select count(*) into n from visits where member_id=m and location_id=loc and cycle_no=c.cycle_no and reversed_at is null;
     if n=u.threshold then
      update cycles set completed_at=t where member_id=m and location_id=loc and cycle_no=c.cycle_no;
      insert into rewards(member_id,location_id,cycle_no,issued_at,expires_at) values(m,loc,c.cycle_no,t,((t at time zone 'America/Toronto')::date+u.valid_days)::timestamp at time zone 'America/Toronto') returning * into w;
      insert into events(kind,dedupe_key,member_id,location_id) values('reward_issued',w.id,m,loc);
     end if;
    elsif op='approve' then
     insert into redemptions(reward_id,request_id,location_id,redeemed_at) values(w.id,r.id,loc,t);
     insert into events(kind,dedupe_key,member_id,location_id) values('reward_redeemed',w.id,m,loc);
    end if;
   end if;
  end if;
  return jsonb_build_object('id',r.id,'ref',r.match_ref,'purpose',r.purpose,'status',r.status,'expires',r.expires_at,'terms',array[u.terms_fr,u.terms_en],'reward',array[u.reward_fr,u.reward_en]);
 end if;
 if token is null then select * into r from requests where member_id=a and location_id=loc order by created_at desc,id limit 1; end if;
 return extra||jsonb_build_object('brands',(select count(distinct brand_id) from visits where member_id=a and reversed_at is null),'serial',(select waitlist_no from members where id=a),'gold',exists(select from gold_members where member_id=a),
 'saved',exists(select from favorites where member_id=a and location_id=loc),'enrolled',coalesce(e.accepted_version=u.version,false),
 'version',u.version,'terms',array[u.terms_fr,u.terms_en],'target',u.threshold,'reward',array[u.reward_fr,u.reward_en],
 'id',r.id,'ref',r.match_ref,'purpose',r.purpose,'status',case when r.status='pending' and r.expires_at<=t then 'expired' else r.status end,'expires',r.expires_at,
 'progress',(select count(*) from visits where member_id=a and location_id=loc and cycle_no=c.cycle_no and reversed_at is null),
 'history',coalesce((select jsonb_agg(jsonb_build_object('id',request_id,'date',local_date,'name',restaurant_name,'area',neighborhood,'motif',motif,'cycle',cycle_no,'reversed',reversed_at) order by confirmed_at) from visits where member_id=a and location_id=loc),'[]'),
 'wallet',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'expires',x.expires_at,'reward',array[ru.reward_fr,ru.reward_en],'status',case when d.reward_id is not null then 'used' when x.revoked_at is not null then 'revoked' when x.expires_at<=t then 'expired' else 'available' end)) from rewards x join cycles cy using(member_id,location_id,cycle_no) join rules ru using(location_id,version) left join redemptions d on d.reward_id=x.id where x.member_id=a and x.location_id=loc),'[]'));
end $$;
revoke all on all functions in schema api from public;
grant execute on all functions in schema api to authenticated;
commit;
