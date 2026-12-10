-- Spec 07 (H-24, H-25). Atrasadas y reabrir una completada.
alter table tareas add column reabierta_veces int not null default 0 check (reabierta_veces >= 0);

create or replace function marcar_paso(p_paso uuid, p_hecho boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_tarea tareas%rowtype;
  v_uid uuid := auth.uid();
begin
  perform pg_advisory_xact_lock(hashtext(coalesce(v_uid::text, ''))); -- R11: una sola tarea en ejecución por persona
  select t.* into v_tarea from tareas t join pasos p on p.tarea_id = t.id where p.id = p_paso and not p.quitado for update of t;
  if not found or not staff_ve_tarea(v_tarea.id) then
    raise exception 'No tienes acceso a esta tarea.' using errcode = '42501';
  end if;
  if v_tarea.completada_por is not null then
    raise exception 'La tarea ya está completada.' using errcode = 'P0001';
  end if;
  -- N-17, S-27: pasada la hora solo sigue quien ya la había empezado (atrasada).
  if v_tarea.vence <= now() and not (
       v_tarea.ejecuta_por = v_uid and exists (select 1 from pasos where tarea_id = v_tarea.id and hecho and not quitado)) then
    if v_tarea.ejecuta_por is not null and exists (select 1 from pasos where tarea_id = v_tarea.id and hecho and not quitado) then
      raise exception 'Está atrasada: solo la puede terminar quien la empezó.' using errcode = 'P0001';
    end if;
    raise exception 'La tarea venció. Un administrador debe cambiarle la fecha.' using errcode = 'P0001';
  end if;
  if v_tarea.ejecuta_por is not null and v_tarea.ejecuta_por <> v_uid
     and exists (select 1 from pasos where tarea_id = v_tarea.id and hecho and not quitado) then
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
  if v_tarea.vence <= now() and not (
       v_tarea.ejecuta_por = auth.uid() and exists (select 1 from pasos where tarea_id = p_tarea and hecho and not quitado)) then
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

-- R30, N-18, S-28: reabrir una completada. Vuelve a pendiente con los mismos responsables y los pasos desmarcados.
create function reabrir_tarea(p_tarea uuid, p_vence timestamptz, p_aclaracion text default '') returns void
language plpgsql security definer set search_path = public as $$
declare
  v_tarea tareas%rowtype;
  v_a text := trim(coalesce(p_aclaracion, ''));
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
  if length(v_ind) > 1000 then
    raise exception 'Las indicaciones con la aclaración pasan de 1000 caracteres.' using errcode = 'P0001';
  end if;
  update tareas set completada_por = null, ejecuta_por = null, vence = p_vence, indicaciones = v_ind,
         reabierta_veces = reabierta_veces + 1, en_edicion_por = null, en_edicion_desde = null
   where id = p_tarea;
  update pasos set hecho = false where tarea_id = p_tarea and not quitado;
end $$;

revoke all on function reabrir_tarea(uuid, timestamptz, text) from public, anon;
grant execute on function reabrir_tarea(uuid, timestamptz, text) to authenticated;
