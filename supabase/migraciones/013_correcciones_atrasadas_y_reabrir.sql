-- Spec 07, correcciones de la revisión adversarial.
-- 1. En una atrasada no se desmarca el último paso (se perdería el permiso de terminarla).
-- 2. No se marca una atrasada mientras un administrador le cambia la fecha (si no, se pierden pasos al guardar, S-22).
-- 3. Al reabrir salen los responsables desactivados (C-08, S-24) y queda quién la había completado (registro, R23).
-- 4. La aclaración se recorta igual que en el frontend (espacios, tabuladores y saltos de línea).
-- 5. Mensajes claros para quien no empezó una atrasada.
alter table tareas add column completada_antes_por uuid references perfiles (id);

create or replace function marcar_paso(p_paso uuid, p_hecho boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_tarea tareas%rowtype;
  v_uid uuid := auth.uid();
  v_empezada boolean;
begin
  perform pg_advisory_xact_lock(hashtext(coalesce(v_uid::text, ''))); -- R11: una sola tarea en ejecución por persona
  select t.* into v_tarea from tareas t join pasos p on p.tarea_id = t.id where p.id = p_paso and not p.quitado for update of t;
  if not found or not staff_ve_tarea(v_tarea.id) then
    raise exception 'No tienes acceso a esta tarea.' using errcode = '42501';
  end if;
  if v_tarea.completada_por is not null then
    raise exception 'La tarea ya está completada.' using errcode = 'P0001';
  end if;
  v_empezada := v_tarea.ejecuta_por is not null and exists (select 1 from pasos where tarea_id = v_tarea.id and hecho and not quitado);
  -- N-17, S-27: pasada la hora solo sigue quien ya la había empezado (atrasada).
  if v_tarea.vence <= now() then
    if not v_empezada then
      raise exception 'La tarea venció. Un administrador debe cambiarle la fecha.' using errcode = 'P0001';
    end if;
    if v_tarea.ejecuta_por <> v_uid then
      raise exception 'Está atrasada: solo la puede terminar quien la empezó.' using errcode = 'P0001';
    end if;
    if v_tarea.en_edicion_por is not null and v_tarea.en_edicion_desde > now() - interval '10 minutes' then
      raise exception 'Un administrador le está cambiando la fecha. Espera un momento.' using errcode = 'P0001';
    end if;
    if not p_hecho and (select count(*) from pasos where tarea_id = v_tarea.id and hecho and not quitado) <= 1
       and exists (select 1 from pasos where id = p_paso and hecho) then
      raise exception 'En una atrasada no puedes desmarcar el último paso: ya no la podrías terminar.' using errcode = 'P0001';
    end if;
  end if;
  if v_empezada and v_tarea.ejecuta_por <> v_uid then
    raise exception 'Otra persona la está ejecutando.' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from tareas o
    where o.id <> v_tarea.id and o.ejecuta_por = v_uid and o.completada_por is null and not o.eliminada and o.vence > now()
      and exists (select 1 from pasos where tarea_id = o.id and hecho and not quitado)
  ) then
    raise exception 'Termina primero la tarea que tienes en ejecución.' using errcode = 'P0001';
  end if;

  update pasos set hecho = p_hecho where id = p_paso;
  update tareas
     set ejecuta_por = case when exists (select 1 from pasos where tarea_id = v_tarea.id and hecho and not quitado)
                            then coalesce(ejecuta_por, v_uid) else null end
   where id = v_tarea.id;
end $$;

create or replace function guardar_observaciones(p_tarea uuid, p_texto text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_tarea tareas%rowtype;
begin
  select * into v_tarea from tareas where id = p_tarea for update;
  if not found or not staff_ve_tarea(p_tarea) then
    raise exception 'No tienes acceso a esta tarea.' using errcode = '42501';
  end if;
  if v_tarea.completada_por is not null then raise exception 'La tarea ya está completada.' using errcode = 'P0001'; end if;
  if v_tarea.vence <= now() and v_tarea.ejecuta_por is distinct from auth.uid() then
    if v_tarea.ejecuta_por is not null then
      raise exception 'Está atrasada: solo la puede terminar quien la empezó.' using errcode = 'P0001';
    end if;
    raise exception 'La tarea venció. Un administrador debe cambiarle la fecha.' using errcode = 'P0001';
  end if;
  if v_tarea.ejecuta_por is not null and v_tarea.ejecuta_por <> auth.uid() then
    raise exception 'Otra persona la está ejecutando.' using errcode = 'P0001';
  end if;
  update tareas set observaciones = left(coalesce(p_texto, ''), 2000) where id = p_tarea;
end $$;

create or replace function finalizar_tarea(p_tarea uuid, p_observaciones text default '') returns void
language plpgsql security definer set search_path = public as $$
declare
  v_tarea tareas%rowtype;
  v_uid uuid := auth.uid();
begin
  select * into v_tarea from tareas where id = p_tarea for update;
  if not found or not staff_ve_tarea(p_tarea) then
    raise exception 'No tienes acceso a esta tarea.' using errcode = '42501';
  end if;
  if v_tarea.completada_por is not null then
    raise exception 'La tarea ya está completada.' using errcode = 'P0001';
  end if;
  if v_tarea.vence <= now() and v_tarea.ejecuta_por is distinct from v_uid then -- N-17: la atrasada la termina quien la empezó
    if v_tarea.ejecuta_por is not null then
      raise exception 'Está atrasada: solo la puede terminar quien la empezó.' using errcode = 'P0001';
    end if;
    raise exception 'La tarea venció. Un administrador debe cambiarle la fecha.' using errcode = 'P0001';
  end if;
  if v_tarea.ejecuta_por is distinct from v_uid then
    raise exception 'Solo quien la está ejecutando puede finalizarla.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from pasos where tarea_id = p_tarea and not quitado)
     or exists (select 1 from pasos where tarea_id = p_tarea and not quitado and not hecho) then
    raise exception 'Faltan pasos por marcar.' using errcode = 'P0001';
  end if;
  update tareas set completada_por = v_uid, observaciones = left(coalesce(p_observaciones, ''), 2000) where id = p_tarea;
end $$;

-- R30, N-18, S-28: reabrir una completada. Vuelve a pendiente con los responsables activos y los pasos desmarcados.
create or replace function reabrir_tarea(p_tarea uuid, p_vence timestamptz, p_aclaracion text default '') returns void
language plpgsql security definer set search_path = public as $$
declare
  v_tarea tareas%rowtype;
  v_a text := btrim(coalesce(p_aclaracion, ''), E' \t\r\n');
  v_ind text;
begin
  if not es_admin() then raise exception 'Solo un administrador puede reabrir tareas.' using errcode = '42501'; end if;
  select * into v_tarea from tareas where id = p_tarea for update;
  if not found or v_tarea.eliminada then raise exception 'La tarea ya no existe.' using errcode = 'P0001'; end if;
  if v_tarea.completada_por is null then raise exception 'Solo se reabre una tarea completada.' using errcode = 'P0001'; end if;
  if p_vence is null or p_vence <= now() then raise exception 'Elige una fecha y hora futuras.' using errcode = 'P0001'; end if;
  v_ind := case when v_a = '' then v_tarea.indicaciones
                when v_tarea.indicaciones = '' then 'Aclaración: ' || v_a
                else v_tarea.indicaciones || E'\n\n' || 'Aclaración: ' || v_a end;
  if char_length(v_ind) > 1000 then
    raise exception 'Las indicaciones con la aclaración pasan de 1000 caracteres.' using errcode = 'P0001';
  end if;
  update tareas set completada_antes_por = completada_por, completada_por = null, ejecuta_por = null, vence = p_vence,
         indicaciones = v_ind, reabierta_veces = reabierta_veces + 1, en_edicion_por = null, en_edicion_desde = null
   where id = p_tarea;
  update pasos set hecho = false where tarea_id = p_tarea and not quitado;
  -- C-08, S-24: un responsable desactivado no vuelve a una tarea abierta. Se marca como quitado, no se borra.
  update tarea_responsables r set quitado = true
   where r.tarea_id = p_tarea and not r.quitado
     and exists (select 1 from perfiles u where u.id = r.usuario_id and not u.activo);
end $$;
