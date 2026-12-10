-- Spec 09, correcciones de la revisión adversarial.
-- Coordenadas dentro del rango del planeta: Haversine es periódica y aceptaba lat + 360.
alter table lugares add constraint lugares_rango_coordenadas
  check (lat is null or (lat between -90 and 90 and lng between -180 and 180));

create or replace function ubicar_lugar(p_lugar text, p_lat double precision, p_lng double precision) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  c_lat constant double precision := -0.19688; -- «Universidad San Francisco de Quito» en OpenStreetMap
  c_lng constant double precision := -78.43592;
  v_km double precision;
begin
  if not es_admin() then raise exception 'Solo un administrador puede ubicar lugares.' using errcode = '42501'; end if;
  if (p_lat is null) <> (p_lng is null) then raise exception 'Falta una coordenada.' using errcode = 'P0001'; end if;
  if p_lat is not null then
    if not (p_lat between -90 and 90 and p_lng between -180 and 180) then
      raise exception 'Ese punto está fuera del campus. Toca un lugar dentro de la USFQ.' using errcode = 'P0001';
    end if;
    v_km := 2 * 6371 * asin(sqrt(
      power(sin(radians(p_lat - c_lat) / 2), 2) + cos(radians(c_lat)) * cos(radians(p_lat)) * power(sin(radians(p_lng - c_lng) / 2), 2)));
    if not (v_km <= 1.5) then raise exception 'Ese punto está fuera del campus. Toca un lugar dentro de la USFQ.' using errcode = 'P0001'; end if;
  end if;
  update lugares set lat = p_lat, lng = p_lng where lower(nombre) = lower(btrim(p_lugar));
  if not found then raise exception 'Ese lugar no existe.' using errcode = 'P0001'; end if;
end $$;
revoke all on function ubicar_lugar(text, double precision, double precision) from public, anon;
grant execute on function ubicar_lugar(text, double precision, double precision) to authenticated;
