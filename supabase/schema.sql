-- Staff Interact2Hack · esquema de base de datos (Supabase / PostgreSQL)
--
-- DISEÑO PARA LA SIGUIENTE ETAPA. El prototipo de hoy guarda los datos en el navegador y NO usa
-- este archivo. Las reglas de quién ve y modifica qué (R1, R2, R3, R12, R16, R24) se definen aquí
-- con RLS, como pide el enunciado, y se probaron en un PostgreSQL local con `pruebas/rls.sql`
-- (no en Supabase real: ver docs/deuda-tecnica.md, D-01).
--
-- Reglas del cliente del 2 de diciembre ya tomadas en cuenta: los usuarios no se borran, se
-- desactivan (columna `activo`, C-08). Nada más del pedido del cliente está aquí todavía.

create type perfil_usuario as enum ('admin', 'staff');

create table perfiles (
  id uuid primary key references auth.users (id) on delete restrict,
  nombre text not null check (length(trim(nombre)) > 0),
  correo text not null unique,
  telefono text not null check (telefono ~ '^[0-9]{10}$'),            -- R2
  perfil perfil_usuario not null,                                     -- R1: uno solo
  master boolean not null default false,                              -- R3
  activo boolean not null default true,                               -- C-08: no se borra
  disponibilidad jsonb,                                               -- R5: {"1":{"desde":"07:00","hasta":"23:00"},...}; null = siempre
  creado_en timestamptz not null default now()
);

create table lugares (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) > 0),
  creado_en timestamptz not null default now()
);
create unique index lugares_nombre_unico on lugares (lower(nombre));  -- R8: sin repetir

create table tareas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(trim(titulo)) > 0),              -- R7, S-13
  lugar_id uuid not null references lugares (id),
  vence timestamptz not null,
  urgente boolean not null default false,                             -- R17
  ejecuta_por uuid references perfiles (id),                          -- R10, R16
  completada_por uuid references perfiles (id),                       -- R14, R16
  observaciones text not null default '',                             -- R15
  eliminada boolean not null default false,                           -- S-06: se oculta, no se pierde
  en_edicion_por uuid references perfiles (id),                       -- R13
  creada_por uuid references perfiles (id),
  creada_en timestamptz not null default now()
);

create table pasos (
  id uuid primary key default gen_random_uuid(),
  tarea_id uuid not null references tareas (id) on delete cascade,
  orden int not null,
  texto text not null check (length(trim(texto)) > 0),
  hecho boolean not null default false,
  unique (tarea_id, orden)
);

create table tarea_responsables (
  tarea_id uuid not null references tareas (id) on delete cascade,
  usuario_id uuid not null references perfiles (id),
  primary key (tarea_id, usuario_id)
);

-- ---------------------------------------------------------------------------------------------
-- Funciones de apoyo. Son SECURITY DEFINER para que las políticas no se llamen a sí mismas.
-- ---------------------------------------------------------------------------------------------

create function es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and perfil = 'admin' and activo)
$$;

create function es_responsable(p_tarea uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tarea_responsables where tarea_id = p_tarea and usuario_id = auth.uid())
$$;

-- R24, R17: el staff ve sus tareas y las urgentes que nadie tiene asignadas.
create function staff_ve_tarea(p_tarea uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from tareas t
    where t.id = p_tarea and not t.eliminada
      and exists (select 1 from perfiles where id = auth.uid() and perfil = 'staff' and activo)
      and (
        exists (select 1 from tarea_responsables r where r.tarea_id = t.id and r.usuario_id = auth.uid())
        or (t.urgente and not exists (select 1 from tarea_responsables r where r.tarea_id = t.id))
      )
  )
$$;

-- R26: el staff ve el teléfono de quienes comparten una tarea con él.
create function comparte_tarea(p_usuario uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from tarea_responsables a join tarea_responsables b on a.tarea_id = b.tarea_id
    where a.usuario_id = auth.uid() and b.usuario_id = p_usuario
  )
$$;

-- R12, R13, R23: un administrador solo cambia una tarea que no está completada, ni en ejecución,
-- ni en edición por otro. Una vencida sí se puede cambiar (R20).
create function admin_puede_cambiar(p_tarea uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select es_admin() and exists (
    select 1 from tareas t
    where t.id = p_tarea
      and t.completada_por is null
      and (t.ejecuta_por is null or t.vence <= now())
      and (t.en_edicion_por is null or t.en_edicion_por = auth.uid())
  )
$$;

-- ---------------------------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------------------------

alter table perfiles enable row level security;
alter table lugares enable row level security;
alter table tareas enable row level security;
alter table pasos enable row level security;
alter table tarea_responsables enable row level security;

-- perfiles: R2, R3, R24, R26. No hay política de DELETE: nadie borra usuarios, se desactivan (C-08).
create policy perfiles_ver on perfiles for select to authenticated
  using (es_admin() or id = auth.uid() or comparte_tarea(id));
create policy perfiles_crear on perfiles for insert to authenticated with check (es_admin());
create policy perfiles_cambiar on perfiles for update to authenticated
  using (es_admin()) with check (es_admin());

-- lugares: R8.
create policy lugares_ver on lugares for select to authenticated using (true);
create policy lugares_crear on lugares for insert to authenticated with check (es_admin());

-- tareas: R12, R13, R23, R24. Sin DELETE: eliminar es poner eliminada = true (S-06).
create policy tareas_ver on tareas for select to authenticated
  using (es_admin() or staff_ve_tarea(id));
create policy tareas_crear on tareas for insert to authenticated with check (es_admin());
create policy tareas_cambiar on tareas for update to authenticated
  using (admin_puede_cambiar(id)) with check (es_admin());

-- pasos y responsables: solo los cambia un administrador, con las mismas reglas que la tarea.
-- El staff cambia pasos únicamente con marcar_paso() más abajo.
create policy pasos_ver on pasos for select to authenticated
  using (es_admin() or staff_ve_tarea(tarea_id));
create policy pasos_crear on pasos for insert to authenticated with check (admin_puede_cambiar(tarea_id));
create policy pasos_cambiar on pasos for update to authenticated
  using (admin_puede_cambiar(tarea_id)) with check (admin_puede_cambiar(tarea_id));
create policy pasos_quitar on pasos for delete to authenticated using (admin_puede_cambiar(tarea_id));

create policy responsables_ver on tarea_responsables for select to authenticated
  using (es_admin() or usuario_id = auth.uid() or staff_ve_tarea(tarea_id));
create policy responsables_crear on tarea_responsables for insert to authenticated
  with check (admin_puede_cambiar(tarea_id));
create policy responsables_quitar on tarea_responsables for delete to authenticated
  using (admin_puede_cambiar(tarea_id));

-- ---------------------------------------------------------------------------------------------
-- Acciones del staff. Pasan por funciones para que R10, R11, R14 y R16 las haga cumplir la base
-- de datos y no solo la pantalla.
-- ---------------------------------------------------------------------------------------------

-- R10, R11, R16, R20: marcar o desmarcar un paso.
create function marcar_paso(p_paso uuid, p_hecho boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_tarea tareas%rowtype;
  v_uid uuid := auth.uid();
begin
  select t.* into v_tarea from tareas t join pasos p on p.tarea_id = t.id where p.id = p_paso for update of t;
  if not found or not staff_ve_tarea(v_tarea.id) then
    raise exception 'No tienes acceso a esta tarea.' using errcode = '42501';
  end if;
  if v_tarea.completada_por is not null then
    raise exception 'La tarea ya está completada.' using errcode = 'P0001';
  end if;
  if v_tarea.vence <= now() then
    raise exception 'La tarea venció. Un administrador debe cambiarle la fecha.' using errcode = 'P0001';
  end if;
  if v_tarea.ejecuta_por is not null and v_tarea.ejecuta_por <> v_uid then
    raise exception 'Otra persona la está ejecutando.' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from tareas o
    where o.id <> v_tarea.id and o.ejecuta_por = v_uid and o.completada_por is null and not o.eliminada and o.vence > now()
  ) then
    raise exception 'Termina primero la tarea que tienes en ejecución.' using errcode = 'P0001';
  end if;

  update pasos set hecho = p_hecho where id = p_paso;
  update tareas
     set ejecuta_por = case when exists (select 1 from pasos where tarea_id = v_tarea.id and hecho)
                            then coalesce(ejecuta_por, v_uid) else null end
   where id = v_tarea.id;
end $$;

-- R14, R15, R16: finalizar con todos los pasos marcados; queda el nombre de quien la completó.
create function finalizar_tarea(p_tarea uuid, p_observaciones text default '') returns void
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
  if v_tarea.vence <= now() then
    raise exception 'La tarea venció. Un administrador debe cambiarle la fecha.' using errcode = 'P0001';
  end if;
  if v_tarea.ejecuta_por is distinct from v_uid then
    raise exception 'Solo quien la está ejecutando puede finalizarla.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from pasos where tarea_id = p_tarea)
     or exists (select 1 from pasos where tarea_id = p_tarea and not hecho) then
    raise exception 'Faltan pasos por marcar.' using errcode = 'P0001';
  end if;
  update tareas set completada_por = v_uid, observaciones = coalesce(p_observaciones, '') where id = p_tarea;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Permisos. La clave pública (anon) no puede nada; quien entra es `authenticated`.
-- ---------------------------------------------------------------------------------------------

revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from public, anon;
grant select, insert, update on perfiles, lugares, tareas to authenticated;
grant select, insert, update, delete on pasos, tarea_responsables to authenticated;
grant execute on function es_admin(), es_responsable(uuid), staff_ve_tarea(uuid), comparte_tarea(uuid),
  admin_puede_cambiar(uuid), marcar_paso(uuid, boolean), finalizar_tarea(uuid, text) to authenticated;
