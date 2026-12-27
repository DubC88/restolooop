-- Fresh Supabase project only. Run as migration owner. No API grants or seed data.
begin;
create schema passport;
revoke all on schema passport from public, anon, authenticated;
set local search_path = passport, pg_catalog;

create table trusted_issuers(issuer text primary key);
create table profiles (
 id uuid primary key default gen_random_uuid(), issuer text not null references trusted_issuers, clerk_subject text not null,
 unique(issuer,clerk_subject), disabled_at timestamptz, display_name text,
 locale text not null default 'fr-CA' check(locale in ('fr-CA','en-CA')),
 birthday_mmdd int check(birthday_mmdd is null or birthday_mmdd between 101 and 1231 and make_date(2000,birthday_mmdd/100,birthday_mmdd%100) is not null),
 created_at timestamptz not null default now()
);
create table members (
 id uuid primary key references profiles, verified_at timestamptz not null default now(),
 waitlist_no bigint generated always as identity unique, activated_at timestamptz, suspended_at timestamptz
);
create table consents (
 id bigint generated always as identity primary key, user_id uuid not null references profiles,
 purpose text not null, version text not null, granted boolean not null, recorded_at timestamptz not null default now()
);
create index consent_latest on consents(user_id,purpose,recorded_at desc,id desc);
create table areas (id uuid primary key default gen_random_uuid(), city text not null, name text not null, unique(city,name));
create table interests (slug text primary key, category text not null check(category in ('food','venue','diet')), fr text not null,en text not null);
create table member_areas (member_id uuid references members, area_id uuid references areas, primary key(member_id,area_id));
create table member_interests (member_id uuid references members, slug text references interests, primary key(member_id,slug));
create table invitations (
 id uuid primary key default gen_random_uuid(), inviter uuid not null references members, code_digest text not null unique,
 created_at timestamptz not null default now(), expires_at timestamptz, revoked_at timestamptz, unique(id,inviter)
);
create index invite_by_member on invitations(inviter,created_at desc);
create table referrals (
 invitee uuid primary key references members, inviter uuid not null, invitation_id uuid not null,
 qualified_at timestamptz not null default now(), check(invitee<>inviter),
 foreign key(invitation_id,inviter) references invitations(id,inviter)
);
create index referral_by_inviter on referrals(inviter,qualified_at desc);
-- A member is Gold iff present on either side of a qualified referral.
create view gold_members as select inviter as member_id from referrals union select invitee from referrals;

create table organizations (id uuid primary key default gen_random_uuid(), name text not null, created_at timestamptz not null default now());
create table brands(id uuid primary key default gen_random_uuid(), name text not null);
create table locations (
 brand_id uuid not null references brands, approved_at timestamptz, motif text not null default '01',
 id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations,
 area_id uuid not null references areas, name text not null, slug text not null unique,
 address text not null, photo_key text, description_fr text,description_en text,
 timezone text not null default 'America/Toronto',
 status text not null default 'draft' check(status in ('draft','active','paused','closed')),
 created_at timestamptz not null default now()
);
create index org_locations on locations(org_id,id);
create index discover_area on locations(area_id,name,id) where status='active';
create table location_hours (location_id uuid references locations, iso_day smallint check(iso_day between 1 and 7),
 opens time, closes time not null, primary key(location_id,iso_day,opens), check(opens<>closes));
create table location_tags (location_id uuid references locations, slug text references interests, primary key(location_id,slug));
create index by_interest on location_tags(slug,location_id);
create table favorites (member_id uuid references members, location_id uuid references locations, primary key(member_id,location_id));
create table applications (
 id uuid primary key default gen_random_uuid(), applicant uuid not null references profiles, location_id uuid not null references locations,
 status text not null default 'draft' check(status in ('draft','submitted','changes','approved','rejected')),
 submitted_at timestamptz, reviewed_at timestamptz, reviewer uuid references profiles, notes text
);
create index application_queue on applications(status,submitted_at);
create index applicant_history on applications(applicant,location_id);
create table operators (user_id uuid primary key references profiles, sensitive_access boolean not null default false, revoked_at timestamptz);
create table location_roles (
 location_id uuid references locations,user_id uuid references profiles,
 role text not null check(role in ('owner','staff')), granted_at timestamptz not null default now(), revoked_at timestamptz,
 primary key(location_id,user_id)
);
create index my_locations on location_roles(user_id,location_id) where revoked_at is null;
create table placements (
 id uuid primary key default gen_random_uuid(), location_id uuid not null references locations,
 kind text not null check(kind in ('counter','table','takeout','receipt','window','custom')),
 label text not null, is_default boolean not null default false, disabled_at timestamptz,
 created_at timestamptz not null default now(), check(not is_default or kind='counter'), unique(id,location_id)
);
create unique index default_counter on placements(location_id) where is_default;
create index location_placements on placements(location_id,created_at desc);
create table qr_links (
 code uuid primary key default gen_random_uuid(), placement_id uuid not null references placements,
 created_at timestamptz not null default now(), revoked_at timestamptz
);
create unique index current_link on qr_links(placement_id) where revoked_at is null;
create table qr_opens (
 id bigint generated always as identity primary key, code uuid not null references qr_links,
 session_key uuid, eligible boolean not null, opened_at timestamptz not null default now()
);
create index opens_by_link on qr_opens(code,opened_at desc);
create index attribution_lookup on qr_opens(session_key,opened_at desc,id desc) where eligible and session_key is not null;

-- One permanent local program per location. Its key is location_id.
create table programs (
 location_id uuid primary key references locations, paused boolean not null default true,
 token_seconds int not null default 90 check(token_seconds between 15 and 600),
 repeat_warning_seconds int not null default 900 check(repeat_warning_seconds>=0)
);
create table rules (
 location_id uuid references programs, version int check(version>0),
 published_at timestamptz, retired_at timestamptz, starts_at timestamptz not null, ends_at timestamptz,
 threshold int not null check(threshold>0), minimum_cents int not null check(minimum_cents>=0),
 pre_tax boolean not null, reward_fr text not null, reward_en text not null,
 terms_fr text not null, terms_en text not null, valid_days int not null check(valid_days>0),
 primary key(location_id,version), check(ends_at>starts_at), check(retired_at is null or published_at is not null)
);
create unique index current_rule on rules(location_id) where published_at is not null and retired_at is null;
create table enrollments (
 held boolean not null default false, accepted_version int not null, accepted_at timestamptz not null default now(), foreign key(location_id,accepted_version) references rules,
 member_id uuid references members, location_id uuid references programs, enrolled_at timestamptz not null default now(),
 primary key(member_id,location_id)
);
create index enrolled_period on enrollments(location_id,enrolled_at desc,member_id);
create table cycles (
 member_id uuid, location_id uuid, cycle_no int check(cycle_no>0), version int not null,
 started_at timestamptz not null default now(), completed_at timestamptz,
 primary key(member_id,location_id,cycle_no), foreign key(member_id,location_id) references enrollments,
 foreign key(location_id,version) references rules
);
create unique index open_cycle on cycles(member_id,location_id) where completed_at is null;
create table rewards (
 id uuid primary key default gen_random_uuid(), member_id uuid not null,location_id uuid not null,cycle_no int not null,
 issued_at timestamptz not null default now(), expires_at timestamptz not null, revoked_at timestamptz,
 check(expires_at>issued_at), foreign key(member_id,location_id,cycle_no) references cycles,
 unique(member_id,location_id,cycle_no),unique(id,member_id,location_id)
);
create index reward_period on rewards(location_id,issued_at desc);
create index wallet on rewards(member_id,expires_at) where revoked_at is null;
create table requests (
 id uuid primary key default gen_random_uuid(),member_id uuid not null,location_id uuid not null,
 purpose text not null check(purpose in ('visit','redeem')), reward_id uuid, token_digest text not null unique,
 match_ref text not null, created_at timestamptz not null default now(), expires_at timestamptz not null,
 viewed_at timestamptz, viewed_by uuid references profiles, decided_at timestamptz, decided_by uuid references profiles,
 override_reason text, status text not null default 'pending' check(status in ('pending','approved','rejected','expired','cancelled')),
 foreign key(member_id,location_id) references enrollments,
 foreign key(reward_id,member_id,location_id) references rewards(id,member_id,location_id),
 check((purpose='redeem')=(reward_id is not null)), check(expires_at>created_at),
 check(status not in ('approved','rejected') or (decided_by is not null and decided_at is not null and decided_at>=created_at and decided_at<expires_at)),
 unique(id,member_id,location_id,purpose,status),unique(id,reward_id,location_id,status)
);
create unique index pending_once on requests(member_id,location_id,purpose) where status='pending';
create unique index pending_ref on requests(location_id,match_ref) where status='pending';
create index staff_queue on requests(location_id,expires_at,id) where status='pending';
create index staff_metrics on requests(location_id,decided_at,decided_by) where decided_at is not null;
create table visits (
 request_id uuid primary key, member_id uuid not null, location_id uuid not null,cycle_no int not null,
 purpose text generated always as ('visit'::text) stored, status text generated always as ('approved'::text) stored,
 confirmed_at timestamptz not null default now(), reversed_at timestamptz,
 brand_id uuid not null references brands, motif text not null, rule_version int not null, restaurant_name text not null, neighborhood text not null, local_date date not null,
 foreign key(request_id,member_id,location_id,purpose,status) references requests(id,member_id,location_id,purpose,status),
 foreign key(member_id,location_id,cycle_no) references cycles
);
create index period_visits on visits(location_id,confirmed_at desc,member_id) where reversed_at is null;
create index repeat_visits on visits(location_id,member_id,confirmed_at) where reversed_at is null;
create index passport_history on visits(member_id,confirmed_at desc);
create index cycle_visits on visits(member_id,location_id,cycle_no);
create table stamp_ledger (
 visit_id uuid references visits, delta smallint check(delta in (-1,1)), actor uuid not null references profiles,
 recorded_at timestamptz not null default now(), reason text, primary key(visit_id,delta),
 check(delta=1 or nullif(trim(reason),'') is not null)
);
create table redemptions (
 reward_id uuid primary key, request_id uuid not null unique,location_id uuid not null,
 status text generated always as ('approved'::text) stored, redeemed_at timestamptz not null default now(),
 foreign key(request_id,reward_id,location_id,status) references requests(id,reward_id,location_id,status)
);
create index redeemed_period on redemptions(location_id,redeemed_at desc);
create table audit_log (
 id bigint generated always as identity primary key, location_id uuid references locations,actor uuid not null references profiles,
 action text not null,subject text not null,reason text, needs_review boolean not null default false,
 recorded_at timestamptz not null default now()
);
create index support_history on audit_log(location_id,recorded_at desc);
create index review_queue on audit_log(recorded_at) where needs_review;
create table events (
 id bigint generated always as identity primary key, kind text not null,dedupe_key text not null,
 member_id uuid references members,location_id uuid references locations,open_id bigint references qr_opens,
 occurred_at timestamptz not null default now(),unique(kind,dedupe_key)
);
create index event_period on events(location_id,kind,occurred_at desc);
create index attributed_events on events(open_id,kind) where open_id is not null;
create table campaign(singleton boolean primary key default true check(singleton),closed_at timestamptz);
insert into campaign default values;
create schema api;
revoke all on schema api from public;
grant usage on schema api to authenticated,anon;
create function passport.actor() returns uuid language sql stable security definer set search_path='' as $$
 select id from passport.profiles where issuer=auth.jwt()->>'iss' and clerk_subject=auth.jwt()->>'sub'
 and disabled_at is null and auth.jwt()->>'role'='authenticated' and nullif(auth.jwt()->>'sid','') is not null
$$;
revoke all on function passport.actor() from public;
do $$
declare t record;
begin
 for t in select tablename from pg_tables where schemaname='passport' loop
 execute format('alter table passport.%I enable row level security',t.tablename);
 end loop;
end $$;
revoke all on all tables in schema passport from public,anon,authenticated;
revoke all on all sequences in schema passport from public,anon,authenticated;
commit;
