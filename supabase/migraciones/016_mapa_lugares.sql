-- Spec 09 (H-30). Posición de cada lugar en el mapa 3D del campus (idea nuestra, S-30).
alter table lugares add column lat double precision, add column lng double precision;
alter table lugares add constraint lugares_ubicacion_completa check ((lat is null) = (lng is null));

-- H-30.b, H-30.c, H-30.e: solo administradores, a 1,5 km o menos del centro del campus. Con null se quita del mapa.
create function ubicar_lugar(p_lugar text, p_lat double precision, p_lng double precision) returns void
language plpgsql security definer set search_path = public as $$
declare
  c_lat constant double precision := -0.19688; -- «Universidad San Francisco de Quito» en OpenStreetMap
  c_lng constant double precision := -78.43592;
  v_km double precision;
begin
  if not es_admin() then raise exception 'Solo un administrador puede ubicar lugares.' using errcode = '42501'; end if;
  if (p_lat is null) <> (p_lng is null) then raise exception 'Falta una coordenada.' using errcode = 'P0001'; end if;
  if p_lat is not null then
    v_km := 2 * 6371 * asin(sqrt(
      power(sin(radians(p_lat - c_lat) / 2), 2) + cos(radians(c_lat)) * cos(radians(p_lat)) * power(sin(radians(p_lng - c_lng) / 2), 2)));
    if v_km > 1.5 then raise exception 'Ese punto está fuera del campus. Toca un lugar dentro de la USFQ.' using errcode = 'P0001'; end if;
  end if;
  update lugares set lat = p_lat, lng = p_lng where lower(nombre) = lower(btrim(p_lugar));
  if not found then raise exception 'Ese lugar no existe.' using errcode = 'P0001'; end if;
end $$;
revoke all on function ubicar_lugar(text, double precision, double precision) from public, anon;
grant execute on function ubicar_lugar(text, double precision, double precision) to authenticated;

-- S-30: puntos de OpenStreetMap («Teatro Casa Blanca» y «Teatro Calderón de la Barca»). Los demás, sin ubicar.
update lugares set lat = -0.19677, lng = -78.43511 where nombre = 'Casa Blanca' and lat is null;
update lugares set lat = -0.19599, lng = -78.43607 where nombre = 'Teatro Calderón de la Barca' and lat is null;
