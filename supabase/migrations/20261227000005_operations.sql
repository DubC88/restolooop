begin;
-- Initial setup is restricted to the migration owner, with no public RPC.
create function passport.bootstrap(subject_id uuid) returns void language plpgsql security definer set search_path=pg_catalog,passport as $$
begin
 lock table operators in exclusive mode;
 if exists(select from operators) then raise exception 'already initialized'; end if;
 perform from profiles where id=subject_id and disabled_at is null;
 if not found then raise exception 'denied'; end if;
 insert into operators(user_id) values(subject_id);
 insert into audit_log(actor,action,subject) values(subject_id,'bootstrap',subject_id);
end $$;
revoke all on function passport.bootstrap(uuid) from public;
create function api.manage(op text, loc uuid default null, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=pg_catalog,passport as $$
declare a uuid:=actor(); admin boolean; owner_access boolean; b uuid; z uuid; app applications; l locations; placement uuid; field text;
begin
 if a is null or octet_length(payload::text)>4096 or exists(select from members where id=a and suspended_at is not null) then raise exception 'denied'; end if;
 perform from operators where user_id=a and revoked_at is null for share;
 admin:=found;
 if op='applications' then
  return jsonb_build_object('applications',coalesce((select jsonb_agg(jsonb_build_object('name',x.name,'address',x.address,'id',x.id,'status',y.status,'state',x.status,'terms',array[r.terms_fr,r.terms_en],'reward',array[r.reward_fr,r.reward_en],'days',r.valid_days,'target',r.threshold,'owner',y.applicant=a,'notes',y.notes) order by y.submitted_at desc)
    from applications y join locations x on x.id=y.location_id join rules r on r.location_id=x.id and r.version=1 where y.applicant=a or admin),'[]'));
 end if;
 if op='submit' then
  foreach field in array array['name','address','area','city','terms_fr','terms_en','reward_fr','reward_en'] loop
   if nullif(trim(payload->>field),'') is null or length(payload->>field)>300 then raise exception 'invalid'; end if;
  end loop;
  if payload->>'city' not in ('Montréal','Laval') or coalesce((payload->>'target')::int,0) not between 1 and 100 or coalesce((payload->>'days')::int,0) not between 1 and 365 then raise exception 'invalid'; end if;
  insert into areas(name,city) values(payload->>'area',payload->>'city') on conflict(city,name) do update set name=excluded.name returning id into z;
  insert into brands(name) values(payload->>'name') returning id into b;
  loc:=gen_random_uuid();
  insert into organizations(id,name) values(loc,payload->>'name');
  insert into locations(id,brand_id,org_id,area_id,name,address,slug) values(loc,b,loc,z,payload->>'name',payload->>'address',loc::text);
  insert into applications(applicant,location_id,status,submitted_at) values(a,loc,'submitted',now());
  insert into programs(location_id) values(loc);
  insert into rules(location_id,version,starts_at,threshold,minimum_cents,pre_tax,reward_fr,reward_en,terms_fr,terms_en,valid_days)
  values(loc,1,now(),(payload->>'target')::int,0,true,payload->>'reward_fr',payload->>'reward_en',payload->>'terms_fr',payload->>'terms_en',(payload->>'days')::int);
 elsif op='close' and admin then
  update campaign set closed_at=now() where closed_at is null;
  if not found then raise exception 'closed'; end if;
  loc:=null;
 else
  select * into strict l from locations where id=loc for update;
  select * into app from applications where location_id=loc order by submitted_at desc limit 1 for update;
  perform from location_roles where location_id=loc and user_id=a and role='owner' and revoked_at is null for share;
  owner_access:=found;
  if op in ('approve_application','reject_application') and admin and app.applicant<>a and app.status='submitted' then
   update applications set status=case when op='approve_application' then 'approved' else 'rejected' end,reviewer=a,reviewed_at=now(),notes=left(payload->>'reason',300) where id=app.id;
   if op='approve_application' then
    update locations set approved_at=now() where id=loc;
    insert into location_roles(location_id,user_id,role) values(loc,app.applicant,'owner');
    insert into placements(location_id,kind,label,is_default) values(loc,'counter','Comptoir',true) returning id into placement;
    insert into qr_links(placement_id) values(placement);
   end if;
  elsif op='publish' and owner_access and app.status='approved' and l.status='draft' and payload->>'accept'='yes' then
   update rules set published_at=now() where location_id=loc and version=1 and published_at is null;
   if not found then raise exception 'invalid'; end if;
   update programs set paused=false where location_id=loc;
   update locations set status='active' where id=loc;
  elsif op in ('pause','resume') and owner_access and l.status='active' then
   update programs set paused=(op='pause') where location_id=loc;
  elsif op='suspend' and admin and l.status='active' then
   update locations set status='paused' where id=loc;
  elsif op in ('rotate','disable') and owner_access and l.status='active' then
   select id into strict placement from placements where location_id=loc and is_default;
   update qr_links set revoked_at=now() where placement_id=placement and revoked_at is null;
   if op='rotate' then insert into qr_links(placement_id) values(placement); end if;
  elsif op in ('staff_grant','staff_revoke') and owner_access and l.status='active' then
   b:=(payload->>'profile')::uuid;
   if op='staff_grant' then
    perform from profiles where id=b and disabled_at is null;
    if not found then raise exception 'denied'; end if;
    insert into location_roles(location_id,user_id,role) values(loc,b,'staff') on conflict(location_id,user_id) do update set revoked_at=null,granted_at=now() where location_roles.role='staff';
   else
    update location_roles set revoked_at=now() where location_id=loc and user_id=b and role='staff';
   end if;
  else raise exception 'denied'; end if;
 end if;
 insert into audit_log(location_id,actor,action,subject) values(loc,a,op,coalesce(b::text,loc::text,'campaign'));
 return jsonb_build_object('id',loc,'ok',true);
end $$;
revoke all on function api.manage(text,uuid,jsonb) from public;
grant execute on function api.manage(text,uuid,jsonb) to authenticated;
commit;
