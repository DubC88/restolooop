-- Optional private Broadcast. Review existing realtime.messages policies before applying.
begin;
create function passport.can_join(topic text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from passport.members m where m.id=passport.actor() and m.suspended_at is null and topic='member:'||m.id::text)
 or exists(select 1 from passport.location_roles r join passport.locations l on l.id=r.location_id
 where r.user_id=passport.actor() and r.revoked_at is null and l.approved_at is not null and l.status='active' and topic='queue:'||r.location_id::text);
$$;
revoke all on function passport.can_join(text) from public;
grant usage on schema passport to authenticated;
grant execute on function passport.can_join(text) to authenticated;
create policy passport_receive on realtime.messages for select to authenticated
using (extension='broadcast' and (select passport.can_join((select realtime.topic()))));

create function passport.notify_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='referrals' then
  perform realtime.send('{}'::jsonb,'refresh','member:'||new.invitee::text,true);
  perform realtime.send('{}'::jsonb,'refresh','member:'||new.inviter::text,true);
 else
  if tg_table_name='requests' then
   perform realtime.send('{}'::jsonb,'refresh','queue:'||new.location_id::text,true);
  end if;
  perform realtime.send('{}'::jsonb,'refresh','member:'||new.member_id::text,true);
 end if;
 return new;
end $$;
revoke all on function passport.notify_change() from public;
create trigger request_created after insert on passport.requests for each row execute function passport.notify_change();
create trigger request_changed after update of status on passport.requests for each row when (old.status is distinct from new.status) execute function passport.notify_change();
create trigger gold_changed after insert on passport.referrals for each row execute function passport.notify_change();
create trigger visit_corrected after update of reversed_at on passport.visits for each row when (old.reversed_at is distinct from new.reversed_at) execute function passport.notify_change();
commit;
