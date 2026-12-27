begin;
create function api.workspace(join_diner boolean,invite text default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog,passport as $$
declare a uuid:=api.identity(join_diner,invite);
begin
 if exists(select from members where id=a and suspended_at is not null) then raise exception 'denied'; end if;
 return jsonb_build_object('actor',a,'member',(select waitlist_no from members where id=a),
 'admin',exists(select from operators where user_id=a and revoked_at is null),
 'venues',coalesce((select jsonb_agg(jsonb_build_object('name',l.name,'area',ar.name,'city',ar.city,'id',l.id,'role',r.role,'code',q.code) order by l.name)
 from locations l join areas ar on ar.id=l.area_id
 join programs p on p.location_id=l.id
 left join location_roles r on r.user_id=a and r.location_id=l.id and r.revoked_at is null
 left join placements pl on pl.location_id=l.id and pl.is_default and pl.disabled_at is null
 left join qr_links q on q.placement_id=pl.id and q.revoked_at is null
 where l.status='active' and l.approved_at is not null),'[]'));
end $$;
revoke all on function api.workspace(boolean,text) from public;
grant execute on function api.workspace(boolean,text) to authenticated;
commit;
