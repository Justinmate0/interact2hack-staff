-- Spec 18 (R32, S-35): el staff avisa de un problema en una tarea y un administrador lo marca como visto.
create table reportes (
  id uuid primary key default gen_random_uuid(),
  tarea_id uuid not null references tareas (id) on delete cascade,
  autor_id uuid not null references perfiles (id),
  texto text not null check (char_length(texto) between 1 and 300),
  creado_en timestamptz not null default now(),
  visto_por uuid references perfiles (id),
  visto_en timestamptz,
  check ((visto_por is null) = (visto_en is null))
);
create index reportes_tarea on reportes (tarea_id);
create index reportes_autor on reportes (autor_id);
create index reportes_visto on reportes (visto_por);

alter table reportes enable row level security;
-- H-61.c: un administrador activo ve todos; el staff solo los suyos. Sin políticas de escritura: se escribe con las funciones.
create policy reportes_ver on reportes for select to authenticated
  using (es_admin() or autor_id = (select auth.uid()));
revoke all on reportes from anon, authenticated;
grant select on reportes to authenticated;

-- H-60.e: solo staff que ve la tarea, mientras siga abierta. H-60.d: hasta 5 sin ver por tarea y persona.
create function reportar_problema(p_tarea uuid, p_texto text) returns uuid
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
  if (select count(*) from reportes where tarea_id = p_tarea and autor_id = auth.uid() and visto_por is null) >= 5 then
    raise exception 'Ya avisaste varias veces. Espera a que un administrador lo vea.' using errcode = 'P0001';
  end if;
  insert into reportes (tarea_id, autor_id, texto) values (p_tarea, auth.uid(), v_texto) returning id into v_id;
  return v_id;
end $$;
revoke all on function reportar_problema(uuid, text) from public, anon;
grant execute on function reportar_problema(uuid, text) to authenticated;

-- H-61.b: solo administradores. Si ya lo vio alguien, no cambia quién fue el primero.
create function marcar_reporte_visto(p_reporte uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not es_admin() then raise exception 'Solo un administrador puede marcar un aviso como visto.' using errcode = '42501'; end if;
  update reportes set visto_por = auth.uid(), visto_en = now() where id = p_reporte and visto_por is null;
  if not found and not exists (select 1 from reportes where id = p_reporte) then
    raise exception 'Ese aviso no existe.' using errcode = 'P0001';
  end if;
end $$;
revoke all on function marcar_reporte_visto(uuid) from public, anon;
grant execute on function marcar_reporte_visto(uuid) to authenticated;

alter publication supabase_realtime add table reportes;
