-- Spec 06 (H-21, H-23). Aplicada en Supabase el 10-dic-2026.
alter table tareas add column indicaciones text not null default '' check (length(indicaciones) <= 1000);

create function guardar_tarea(
  p_id uuid, p_titulo text, p_lugar text, p_vence timestamptz, p_urgente boolean,
  p_pasos jsonb, p_responsables uuid[], p_indicaciones text default ''
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_lugar uuid;
  v_existe tareas%rowtype;
  v_motivo text;
  v_n int;
  v_nombre text;
begin
  if not es_admin() then raise exception 'Solo un administrador puede guardar tareas.' using errcode = '42501'; end if;
  if coalesce(trim(p_titulo), '') = '' then raise exception 'Escribe un título.' using errcode = 'P0001'; end if;
  if length(trim(coalesce(p_indicaciones, ''))) > 1000 then
    raise exception 'Las indicaciones tienen como máximo 1000 caracteres.' using errcode = 'P0001';
  end if;
  v_nombre := regexp_replace(trim(coalesce(p_lugar, '')), '\s+', ' ', 'g');
  if v_nombre = '' then raise exception 'Escribe el nombre del lugar.' using errcode = 'P0001'; end if;
  if length(v_nombre) > 60 then raise exception 'El nombre del lugar tiene como máximo 60 caracteres.' using errcode = 'P0001'; end if;
  select id into v_lugar from lugares where lower(nombre) = lower(v_nombre);
  if v_lugar is null then
    -- R8, N-14, S-26: «Otro». Solo un administrador llega aquí y el lugar queda en la lista.
    insert into lugares (nombre) values (v_nombre) on conflict (lower(nombre)) do nothing;
    select id into v_lugar from lugares where lower(nombre) = lower(v_nombre);
  end if;
  select count(*) into v_n from jsonb_array_elements(coalesce(p_pasos, '[]')) e where trim(e->>'texto') <> '';
  if v_n = 0 then raise exception 'Agrega al menos un paso.' using errcode = 'P0001'; end if;
  if exists (
    select 1 from unnest(coalesce(p_responsables, '{}')) u
    where not exists (select 1 from perfiles p where p.id = u and p.perfil = 'staff' and p.activo)
  ) then
    raise exception 'Solo se puede asignar staff activo.' using errcode = 'P0001';
  end if;
  if coalesce(array_length(p_responsables, 1), 0) > 10 then
    raise exception 'Una tarea tiene como máximo 10 responsables.' using errcode = 'P0001';
  end if;

  if p_vence <= now() then raise exception 'Elige una fecha y hora futuras.' using errcode = 'P0001'; end if;

  select * into v_existe from tareas where id = p_id for update;
  if not found then
    insert into tareas (id, titulo, lugar_id, vence, urgente, indicaciones, creada_por)
    values (p_id, trim(p_titulo), v_lugar, p_vence, coalesce(p_urgente, false), trim(coalesce(p_indicaciones, '')), auth.uid());
  else
    v_motivo := motivo_no_cambiar(p_id);
    if v_motivo is not null then raise exception '%', v_motivo using errcode = 'P0001'; end if;
    update tareas
       set titulo = trim(p_titulo), lugar_id = v_lugar, vence = p_vence, urgente = coalesce(p_urgente, false), indicaciones = trim(coalesce(p_indicaciones, '')),
           -- R20, S-22: una vencida que se reprograma vuelve a pendiente y conserva sus pasos.
           ejecuta_por = case when v_existe.vence <= now() then null else ejecuta_por end,
           en_edicion_por = null, en_edicion_desde = null
     where id = p_id;
    -- Se quitan marcando, no borrando: los pasos y responsables anteriores quedan como registro.
    update pasos set quitado = true, hecho = false, orden = -nextval('pasos_quitados_seq')::int
     where tarea_id = p_id and not quitado;
    update tarea_responsables set quitado = true where tarea_id = p_id and not quitado;
  end if;

  insert into pasos (tarea_id, orden, texto, hecho)
  select p_id, row_number() over (order by e.n), trim(e.v->>'texto'), coalesce((e.v->>'hecho')::boolean, false)
    from jsonb_array_elements(p_pasos) with ordinality as e(v, n)
   where trim(e.v->>'texto') <> '';
  insert into tarea_responsables (tarea_id, usuario_id, quitado)
  select distinct p_id, u, false from unnest(coalesce(p_responsables, '{}')) u
  on conflict (tarea_id, usuario_id) do update set quitado = false;
end $$;


revoke all on function guardar_tarea(uuid, text, text, timestamptz, boolean, jsonb, uuid[], text) from public, anon;
grant execute on function guardar_tarea(uuid, text, text, timestamptz, boolean, jsonb, uuid[], text) to authenticated;
-- La versión de 7 parámetros quedó sin permiso para nadie (no se borra; ver deuda técnica).
revoke all on function guardar_tarea(uuid, text, text, timestamptz, boolean, jsonb, uuid[]) from public, anon, authenticated;
