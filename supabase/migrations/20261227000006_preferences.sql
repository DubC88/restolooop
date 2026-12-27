begin;
insert into passport.areas(city,name) select case when i<=6 then 'Montréal' else 'Laval' end,n from unnest(array['Villeray','Rosemont','Le Plateau-Mont-Royal','Mile End','Verdun','Ahuntsic','Chomedey','Sainte-Dorothée','Vimont','Laval-des-Rapides','Sainte-Rose','Duvernay']) with ordinality a(n,i) on conflict do nothing;
insert into passport.interests(slug,category,fr,en) values
('brunch', 'food', 'Brunch', 'Brunch'),
('bowls', 'food', 'Bols', 'Bowls'),
('desserts', 'food', 'Desserts', 'Desserts'),
('coffee', 'food', 'Café', 'Coffee'),
('haitian', 'food', 'Haïtienne', 'Haitian'),
('italian', 'food', 'Italienne', 'Italian'),
('lebanese', 'food', 'Libanaise', 'Lebanese'),
('mexican', 'food', 'Mexicaine', 'Mexican'),
('vietnamese', 'food', 'Vietnamienne', 'Vietnamese'),
('quebec', 'food', 'Québécoise', 'Québécois'),
('pizza', 'food', 'Pizza', 'Pizza'),
('ramen', 'food', 'Ramen', 'Ramen'),
('sushi', 'food', 'Sushi', 'Sushi'),
('poutine', 'food', 'Poutine', 'Poutine'),
('bakery', 'venue', 'Boulangerie', 'Bakery'),
('casual', 'venue', 'Bistro', 'Casual dining'),
('quick', 'venue', 'Service rapide', 'Quick service'),
('all', 'food', 'J’aime tout', 'I like everything');
create function api.preferences(arg text default '',detail text default '') returns jsonb language plpgsql security definer set search_path=pg_catalog,passport as $$
declare a uuid:=actor(); v jsonb;
begin
 perform from members where id=a and suspended_at is null for update;
 if not found or length(detail)>300 then raise exception 'denied'; end if;
 if arg='save' then
  v:=detail::jsonb;
  if v?'areas' then
   delete from member_areas where member_id=a;
   insert into member_areas select a,id from areas where name in(select jsonb_array_elements_text(v->'areas'));
  end if;
  if v?'tastes' then
   delete from member_interests where member_id=a and slug in(select slug from interests where category<>'diet');
   insert into member_interests select a,slug from interests where category<>'diet' and slug in(select jsonb_array_elements_text(v->'tastes'));
  end if;
 end if;
 return jsonb_build_object('areas',array(select name from member_areas join areas on area_id=id where member_id=a),
 'tastes',array(select slug from member_interests join interests using(slug) where member_id=a and category<>'diet'));
end $$;
revoke all on function api.preferences(text,text) from public;
grant execute on function api.preferences(text,text) to authenticated;
commit;
