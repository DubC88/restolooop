create role anon;
create role authenticated;
create schema auth;
create schema realtime;
create function auth.jwt() returns jsonb language sql stable as $$ select current_setting('request.jwt.claims',true)::jsonb $$;
create function realtime.send(jsonb,text,text,boolean) returns void language sql as $$ select $$;
create function realtime.topic() returns text language sql as $$ select ''::text $$;
create table realtime.messages(extension text);
alter table realtime.messages enable row level security;
