-- Spec 16 (H-54): prioridad de la tarea. Se muestra y se filtra; no cambia el orden (R22).
-- tareas ya tiene RLS (spec 05); la prioridad solo se escribe con guardar_tarea_v3.
alter table tareas add column prioridad text not null default 'normal';
alter table tareas add constraint tareas_prioridad_valida check (prioridad in ('alta', 'normal', 'baja'));

-- H-54.d: guardar_tarea_v2 valida todo (administrador, candado de edición, lugar, pasos, responsables, fecha)
-- y en la misma transacción se pone la prioridad. v2 queda para pestañas abiertas con la versión anterior.
create function guardar_tarea_v3(
  p_id uuid, p_titulo text, p_lugar text, p_vence timestamptz, p_urgente boolean,
  p_pasos jsonb, p_responsables uuid[], p_indicaciones text default '', p_prioridad text default 'normal'
) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not es_admin() then raise exception 'Solo un administrador puede guardar tareas.' using errcode = '42501'; end if;
  if coalesce(p_prioridad, '') not in ('alta', 'normal', 'baja') then
    raise exception 'La prioridad debe ser alta, normal o baja.' using errcode = 'P0001';
  end if;
  perform guardar_tarea_v2(p_id, p_titulo, p_lugar, p_vence, p_urgente, p_pasos, p_responsables, p_indicaciones);
  update tareas set prioridad = p_prioridad where id = p_id;
end $$;
revoke all on function guardar_tarea_v3(uuid, text, text, timestamptz, boolean, jsonb, uuid[], text, text) from public, anon;
grant execute on function guardar_tarea_v3(uuid, text, text, timestamptz, boolean, jsonb, uuid[], text, text) to authenticated;
