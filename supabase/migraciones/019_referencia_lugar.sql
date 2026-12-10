-- Spec 15 (H-52): referencia para llegar a cada lugar («Edificio H, junto a la pagoda»).
-- lugares ya tiene RLS (spec 05): todos los usuarios activos la leen; solo se escribe con esta función.
alter table lugares add column referencia text;
alter table lugares add constraint lugares_referencia_largo check (referencia is null or char_length(referencia) <= 120);

-- H-52.b: solo administradores. Vacía o con solo espacios, la quita.
create function describir_lugar(p_lugar text, p_referencia text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_ref text := nullif(regexp_replace(btrim(coalesce(p_referencia, '')), '\s+', ' ', 'g'), '');
begin
  if not es_admin() then raise exception 'Solo un administrador puede cambiar la referencia de un lugar.' using errcode = '42501'; end if;
  if char_length(v_ref) > 120 then raise exception 'La referencia tiene como máximo 120 caracteres.' using errcode = 'P0001'; end if;
  update lugares set referencia = v_ref where lower(nombre) = lower(btrim(p_lugar));
  if not found then raise exception 'Ese lugar no existe.' using errcode = 'P0001'; end if;
end $$;
revoke all on function describir_lugar(text, text) from public, anon;
grant execute on function describir_lugar(text, text) to authenticated;
