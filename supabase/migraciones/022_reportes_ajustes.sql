-- Spec 18, revisión adversarial: el staff desactivado ya no lee sus avisos y el límite de 5 resiste dos toques a la vez.
drop policy reportes_ver on reportes;
create policy reportes_ver on reportes for select to authenticated
  using ((select es_admin()) or (autor_id = (select auth.uid()) and (select es_staff())));

create or replace function reportar_problema(p_tarea uuid, p_texto text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_texto text := regexp_replace(btrim(coalesce(p_texto, '')), '\s+', ' ', 'g');
  v_tarea tareas%rowtype;
  v_id uuid;
begin
  select * into v_tarea from tareas where id = p_tarea;
  if not found or not staff_ve_tarea(p_tarea) then
    raise exception 'No tienes acceso a esta tarea.' using errcode = '42501';
  end if;
  if v_tarea.completada_por is not null then raise exception 'La tarea ya está completada.' using errcode = 'P0001'; end if;
  if v_texto = '' then raise exception 'Escribe qué pasó.' using errcode = 'P0001'; end if;
  if char_length(v_texto) > 300 then raise exception 'Máximo 300 caracteres.' using errcode = 'P0001'; end if;
  -- Un candado por tarea y persona: dos avisos a la vez se cuentan uno después del otro.
  perform pg_advisory_xact_lock(hashtextextended(p_tarea::text || auth.uid()::text, 0));
  if (select count(*) from reportes where tarea_id = p_tarea and autor_id = auth.uid() and visto_por is null) >= 5 then
    raise exception 'Ya avisaste varias veces. Espera a que un administrador lo vea.' using errcode = 'P0001';
  end if;
  insert into reportes (tarea_id, autor_id, texto) values (p_tarea, auth.uid(), v_texto) returning id into v_id;
  return v_id;
end $$;
