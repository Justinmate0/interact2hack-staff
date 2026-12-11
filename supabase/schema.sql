-- Staff Interact2Hack · esquema de base de datos (Supabase / PostgreSQL)
--
-- Es el esquema que está aplicado en el proyecto Supabase `interact2hack-staff` (spec 05).
-- Quién ve y modifica qué (R1, R2, R3, R11, R12, R13, R16, R24) lo decide la base de datos con RLS
-- y con funciones `security definer`, no la pantalla. El navegador solo tiene la clave pública.
--
-- Escritura: el navegador NO puede insertar ni cambiar filas de tareas, pasos, responsables ni
-- perfiles directamente. Todo cambio pasa por una función de este archivo (que revisa las reglas)
-- o por la función de servidor `admin-usuarios` (que usa la clave secreta dentro del servidor).
-- Este archivo es el estado final aplicado en Supabase (hasta la migración 022). Las migraciones 001 a 008 se aplicaron con el MCP de Supabase;
-- desde la spec 06 cada migración también queda en `supabase/migraciones/`.

-- ---------------------------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------------------------

create type perfil_usuario as enum ('admin', 'staff');

create table perfiles (
  id uuid primary key references auth.users (id) on delete restrict,
  nombre text not null check (length(trim(nombre)) > 0),
  correo text not null unique check (correo = lower(correo)),
  telefono text not null check (telefono ~ '^[0-9]{10}$'),            -- R2
  perfil perfil_usuario not null,                                     -- R1: uno solo
  master boolean not null default false,                              -- R3
  activo boolean not null default true,                               -- C-08: no se borra
  disponibilidad jsonb,                                               -- R5: 7 rangos {desde,hasta} o null, índice 0 = domingo; null = siempre
  entrega text not null default 'correo' check (entrega in ('correo', 'persona')), -- R4, S-01
  foto text check (foto is null or foto ~ '^[0-9a-f-]{36}/foto-[0-9]{10,16}\.(webp|png|jpeg)$'), -- R2, N-21: ruta en el bucket privado `avatares`
  creado_en timestamptz not null default now()
);

create table lugares (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) > 0),
  creado_en timestamptz not null default now()
);
create unique index lugares_nombre_unico on lugares (lower(nombre));  -- R8: sin repetir
alter table lugares add constraint lugares_nombre_largo check (length(nombre) <= 60); -- N-14
alter table lugares add column lat double precision, add column lng double precision; -- spec 09, S-30: posición en el mapa (null = sin ubicar)
alter table lugares add constraint lugares_ubicacion_completa check ((lat is null) = (lng is null));
alter table lugares add constraint lugares_rango_coordenadas
  check (lat is null or (lat between -90 and 90 and lng between -180 and 180)); -- 017

create table tareas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(trim(titulo)) > 0),              -- R7, S-13
  lugar_id uuid not null references lugares (id),
  vence timestamptz not null,
  urgente boolean not null default false,                             -- R17
  ejecuta_por uuid references perfiles (id),                          -- R10, R16
  completada_por uuid references perfiles (id),                       -- R14, R16
  indicaciones text not null default '' check (length(indicaciones) <= 1000), -- R7, N-16: indicación extra del administrador
  reabierta_veces int not null default 0 check (reabierta_veces >= 0),          -- R30, S-28
  completada_antes_por uuid references perfiles (id),                 -- S-28: quién la había completado antes de reabrirla
  observaciones text not null default '',                             -- R15
  eliminada boolean not null default false,                           -- S-06: se oculta, no se pierde
  en_edicion_por uuid references perfiles (id),                       -- R13
  en_edicion_desde timestamptz,                                       -- R13: el candado vence a los 10 min
  creada_por uuid references perfiles (id),
  creada_en timestamptz not null default now()
);
create index tareas_lugar on tareas (lugar_id);
create index tareas_ejecuta on tareas (ejecuta_por);
create index tareas_completada on tareas (completada_por);
create index tareas_edicion on tareas (en_edicion_por);
create index tareas_creada on tareas (creada_por);

create table pasos (
  id uuid primary key default gen_random_uuid(),
  tarea_id uuid not null references tareas (id) on delete cascade,
  orden int not null,
  texto text not null check (length(trim(texto)) > 0),
  hecho boolean not null default false,
  quitado boolean not null default false,                             -- al editar una tarea, los pasos viejos se marcan, no se borran
  unique (tarea_id, orden)
);
create sequence pasos_quitados_seq;                                   -- da órdenes negativos únicos a los pasos quitados

create table tarea_responsables (
  tarea_id uuid not null references tareas (id) on delete cascade,
  usuario_id uuid not null references perfiles (id),
  quitado boolean not null default false,                             -- se quita marcando, no borrando
  primary key (tarea_id, usuario_id)
);
create index responsables_usuario on tarea_responsables (usuario_id);

-- ---------------------------------------------------------------------------------------------
-- Funciones de apoyo. Son SECURITY DEFINER para que las políticas no se llamen a sí mismas.
-- ---------------------------------------------------------------------------------------------

create function es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and perfil = 'admin' and activo)
$$;

create function es_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and perfil = 'staff' and activo)
$$;

-- R24, R17: el staff ve sus tareas y las urgentes que nadie tiene asignadas.
create function staff_ve_tarea(p_tarea uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select es_staff() and exists (
    select 1 from tareas t
    where t.id = p_tarea and not t.eliminada
      and (
        exists (select 1 from tarea_responsables r where r.tarea_id = t.id and r.usuario_id = auth.uid() and not r.quitado)
        or (t.urgente and not exists (select 1 from tarea_responsables r where r.tarea_id = t.id and not r.quitado))
      )
  )
$$;

-- R16, R26: el staff ve el nombre y el teléfono de quienes comparten una tarea que él ve
-- (responsables, quien la ejecuta y quien la completó).
create function perfil_visible(p_usuario uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from tareas t
    where staff_ve_tarea(t.id)
      and (
        t.ejecuta_por = p_usuario or t.completada_por = p_usuario
        or exists (select 1 from tarea_responsables r where r.tarea_id = t.id and r.usuario_id = p_usuario and not r.quitado)
      )
  )
$$;

-- Motivo por el que un administrador no puede cambiar una tarea, o null si puede.
-- R12 (en ejecución), R13 (en edición por otro, candado de 10 min), R23 (completada).
-- Una vencida sí se puede cambiar (R20) aunque alguien la haya empezado.
create function motivo_no_cambiar(p_tarea uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  t tareas%rowtype;
begin
  if not es_admin() then return 'Solo un administrador puede cambiar tareas.'; end if;
  select * into t from tareas where id = p_tarea;
  if not found or t.eliminada then return 'La tarea ya no existe.'; end if;
  if t.completada_por is not null then return 'Una tarea completada no se edita: queda como registro.'; end if;
  if t.ejecuta_por is not null and t.vence > now()
     and exists (select 1 from pasos where tarea_id = t.id and hecho and not quitado) then
    return 'Está en ejecución: nadie la puede editar ni borrar hasta que termine.';
  end if;
  if t.en_edicion_por is not null and t.en_edicion_por <> auth.uid()
     and t.en_edicion_desde > now() - interval '10 minutes' then
    return 'Otro administrador la está editando.';
  end if;
  return null;
end $$;

-- ---------------------------------------------------------------------------------------------
-- RLS: solo lectura para el navegador (más lugares para administradores).
-- ---------------------------------------------------------------------------------------------

alter table perfiles enable row level security;
alter table lugares enable row level security;
alter table tareas enable row level security;
alter table pasos enable row level security;
alter table tarea_responsables enable row level security;

-- perfiles: R2, R3, R24, R26. Sin políticas de escritura: crear, editar y desactivar pasa por
-- la función de servidor `admin-usuarios`. Nadie borra usuarios (C-08).
create policy perfiles_ver on perfiles for select to authenticated
  using (es_admin() or id = (select auth.uid()) or perfil_visible(id));

-- lugares: R8.
create policy lugares_ver on lugares for select to authenticated using (es_admin() or es_staff());
create policy lugares_crear on lugares for insert to authenticated with check (es_admin());

-- tareas, pasos y responsables: R24. Escritura solo por las funciones de abajo.
create policy tareas_ver on tareas for select to authenticated
  using (es_admin() or staff_ve_tarea(id));
create policy pasos_ver on pasos for select to authenticated
  using (not quitado and (es_admin() or staff_ve_tarea(tarea_id)));
create policy responsables_ver on tarea_responsables for select to authenticated
  using (not quitado and (es_admin() or staff_ve_tarea(tarea_id)));

-- ---------------------------------------------------------------------------------------------
-- Acciones de administradores
-- ---------------------------------------------------------------------------------------------

-- R13: tomar el candado de edición. Falla si otro administrador lo tiene desde hace menos de 10 min.
create function tomar_edicion(p_tarea uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_motivo text;
begin
  perform 1 from tareas where id = p_tarea for update; -- serializa a dos administradores que tocan a la vez
  v_motivo := motivo_no_cambiar(p_tarea);
  if v_motivo is not null then raise exception '%', v_motivo using errcode = 'P0001'; end if;
  update tareas set en_edicion_por = auth.uid(), en_edicion_desde = now() where id = p_tarea;
end $$;

create function soltar_edicion(p_tarea uuid) returns void
language sql security definer set search_path = public as $$
  update tareas set en_edicion_por = null, en_edicion_desde = null
   where id = p_tarea and en_edicion_por = auth.uid();
$$;

-- Al entrar o salir: suelta todo lo que este administrador dejó en edición.
create function soltar_mis_ediciones() returns void
language sql security definer set search_path = public as $$
  update tareas set en_edicion_por = null, en_edicion_desde = null where en_edicion_por = auth.uid();
$$;

-- R7, R8, R9, R17, R20, S-22: crear o editar una tarea con sus pasos y responsables, de una vez.
-- p_pasos: [{"texto": "...", "hecho": false}, ...]. Al editar se conservan los pasos marcados.
create function guardar_tarea(
  p_id uuid, p_titulo text, p_lugar text, p_vence timestamptz, p_urgente boolean,
  p_pasos jsonb, p_responsables uuid[]
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_lugar uuid;
  v_existe tareas%rowtype;
  v_motivo text;
  v_n int;
begin
  if not es_admin() then raise exception 'Solo un administrador puede guardar tareas.' using errcode = '42501'; end if;
  if coalesce(trim(p_titulo), '') = '' then raise exception 'Escribe un título.' using errcode = 'P0001'; end if;
  select id into v_lugar from lugares where lower(nombre) = lower(trim(p_lugar));
  if v_lugar is null then raise exception 'Ese lugar no está en la lista.' using errcode = 'P0001'; end if;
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
    insert into tareas (id, titulo, lugar_id, vence, urgente, creada_por)
    values (p_id, trim(p_titulo), v_lugar, p_vence, coalesce(p_urgente, false), auth.uid());
  else
    v_motivo := motivo_no_cambiar(p_id);
    if v_motivo is not null then raise exception '%', v_motivo using errcode = 'P0001'; end if;
    update tareas
       set titulo = trim(p_titulo), lugar_id = v_lugar, vence = p_vence, urgente = coalesce(p_urgente, false),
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

-- Spec 06 (migraciones 009 y 010): versión con indicaciones adicionales (N-16) y lugar «Otro» (N-14, S-26).
-- Se llama `_v2` porque dos funciones con el mismo nombre dejan ambigua la llamada del sitio anterior.
-- Cuando se publique la spec 06, `guardar_tarea` (la de arriba) se puede dejar sin permiso y borrar.
create function guardar_tarea_v2(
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
  v_nombre := trim(regexp_replace(coalesce(p_lugar, ''), '\s+', ' ', 'g'));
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
       set titulo = trim(p_titulo), lugar_id = v_lugar, vence = p_vence, urgente = coalesce(p_urgente, false), indicaciones = case when p_indicaciones is null then indicaciones else trim(p_indicaciones) end,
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

-- R23, S-06: eliminar oculta la tarea sin perderla.
create function eliminar_tarea(p_tarea uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_motivo text := motivo_no_cambiar(p_tarea);
begin
  if v_motivo is not null then raise exception '%', v_motivo using errcode = 'P0001'; end if;
  update tareas set eliminada = true, en_edicion_por = null, en_edicion_desde = null where id = p_tarea;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Acciones del staff. R10, R11, R14, R15 y R16 las hace cumplir la base de datos.
-- ---------------------------------------------------------------------------------------------

-- R10, R11, R16, R20: marcar o desmarcar un paso.
create function marcar_paso(p_paso uuid, p_hecho boolean) returns void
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

-- R15: guardar las observaciones mientras la tarea sigue abierta.
create function guardar_observaciones(p_tarea uuid, p_texto text) returns void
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

-- R30, N-18, S-28: reabrir una completada. Vuelve a pendiente con los mismos responsables y los pasos desmarcados.
create function reabrir_tarea(p_tarea uuid, p_vence timestamptz, p_aclaracion text default '') returns void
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

-- ---------------------------------------------------------------------------------------------
-- Permisos. La clave pública (anon) no puede nada; quien entra es `authenticated`.
-- ---------------------------------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on sequence pasos_quitados_seq from public, anon, authenticated;
grant select on perfiles, lugares, tareas, pasos, tarea_responsables to authenticated;
grant insert (nombre) on lugares to authenticated;
grant execute on function
  es_admin(), es_staff(), staff_ve_tarea(uuid), perfil_visible(uuid), motivo_no_cambiar(uuid),
  tomar_edicion(uuid), soltar_edicion(uuid), soltar_mis_ediciones(),
  guardar_tarea_v2(uuid, text, text, timestamptz, boolean, jsonb, uuid[], text), eliminar_tarea(uuid),
  marcar_paso(uuid, boolean), guardar_observaciones(uuid, text), finalizar_tarea(uuid, text),
  reabrir_tarea(uuid, timestamptz, text)
to authenticated;

-- D-20 (migración 018): guardar_tarea de 7 parámetros queda sin permiso; la app usa guardar_tarea_v2.

-- Tablas nuevas o funciones nuevas no quedan abiertas por defecto.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- En vivo (H-17): Realtime avisa de los cambios respetando las políticas de lectura.
-- ---------------------------------------------------------------------------------------------

alter publication supabase_realtime add table perfiles, lugares, tareas, pasos, tarea_responsables;

-- ---------------------------------------------------------------------------------------------
-- Datos de ejemplo para la demostración. Solo administradores. Las cuentas (Auth) se cargaron
-- aparte con contraseñas de ejemplo; en producción real se crean con la función `admin-usuarios`.
-- ---------------------------------------------------------------------------------------------

create or replace function reiniciar_demo() returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_casa uuid; v_patio uuid; v_calderon uuid; v_shake uuid;
  v_ana uuid; v_luis uuid; v_mia uuid; v_carla uuid; v_master uuid;
  v_t uuid;
begin
  if not es_admin() then
    raise exception 'Solo un administrador puede reiniciar los datos de ejemplo.' using errcode = '42501';
  end if;
  update tareas set eliminada = true, en_edicion_por = null, en_edicion_desde = null
   where not eliminada and completada_por is null; -- las completadas se conservan
  insert into lugares (nombre) values ('Casa Blanca'), ('Salón Azul'), ('Patio del Da Vinci'), ('Teatro Calderón de la Barca'), ('Teatro Shakespeare')
  on conflict (lower(nombre)) do nothing;
  select id into v_casa from lugares where nombre = 'Casa Blanca';
  select id into v_patio from lugares where nombre = 'Patio del Da Vinci';
  select id into v_calderon from lugares where nombre = 'Teatro Calderón de la Barca';
  select id into v_shake from lugares where nombre = 'Teatro Shakespeare';
  select id into v_master from perfiles where correo = 'master@usfq.edu.ec';
  select id into v_carla from perfiles where correo = 'carla.ruiz@usfq.edu.ec';
  select id into v_ana from perfiles where correo = 'ana.torres@estud.usfq.edu.ec';
  select id into v_luis from perfiles where correo = 'luis.vega@estud.usfq.edu.ec';
  select id into v_mia from perfiles where correo = 'mia.salazar@estud.usfq.edu.ec';

  insert into tareas (titulo, lugar_id, vence, creada_por) values ('Armar el registro de asistentes', v_casa, now() + interval '40 minutes', v_master) returning id into v_t;
  insert into pasos (tarea_id, orden, texto) values (v_t,1,'Colocar las mesas'),(v_t,2,'Imprimir las listas'),(v_t,3,'Probar el lector de QR');
  insert into tarea_responsables (tarea_id, usuario_id) values (v_t, v_ana);
  insert into tareas (titulo, lugar_id, vence, creada_por) values ('Revisar luces y sonido', v_calderon, now() + interval '4 hours', v_master) returning id into v_t;
  insert into pasos (tarea_id, orden, texto) values (v_t,1,'Encender el mezclador'),(v_t,2,'Probar micrófonos'),(v_t,3,'Revisar la iluminación');
  insert into tarea_responsables (tarea_id, usuario_id) values (v_t, v_ana),(v_t, v_luis);
  insert into tareas (titulo, lugar_id, vence, creada_por) values ('Decorar el patio', v_patio, now() + interval '3 hours', v_carla) returning id into v_t;
  insert into pasos (tarea_id, orden, texto) values (v_t,1,'Colgar los letreros'),(v_t,2,'Poner las plantas');
  insert into tareas (titulo, lugar_id, vence, urgente, creada_por) values ('Reponer agua en el teatro', v_shake, now() + interval '2 hours', true, v_carla) returning id into v_t;
  insert into pasos (tarea_id, orden, texto) values (v_t,1,'Llevar las botellas'),(v_t,2,'Llenar las neveras');
  insert into tareas (titulo, lugar_id, vence, ejecuta_por, creada_por) values ('Montar la mesa de premios', v_calderon, now() + interval '150 minutes', v_mia, v_master) returning id into v_t;
  insert into pasos (tarea_id, orden, texto, hecho) values (v_t,1,'Traer los trofeos',true),(v_t,2,'Poner el mantel',false),(v_t,3,'Ordenar los premios',false);
  insert into tarea_responsables (tarea_id, usuario_id) values (v_t, v_mia);
end $$;
revoke all on function reiniciar_demo() from public, anon;
grant execute on function reiniciar_demo() to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Spec 08 (migración 014): nombre y foto propios. Fotos en Supabase Storage, bucket privado.
-- ---------------------------------------------------------------------------------------------

-- R2, N-21: el nombre propio, de 1 a 80 caracteres. Solo cambia la fila de quien llama.
create function cambiar_mi_nombre(p_nombre text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v text := btrim(coalesce(p_nombre, ''), E' \t\r\n ');
begin
  if auth.uid() is null then raise exception 'Inicia sesión de nuevo.' using errcode = '42501'; end if;
  if v !~ '[[:alnum:]]' then raise exception 'Escribe tu nombre.' using errcode = 'P0001'; end if;
  if v ~ E'[\\x01-\\x1f\\x7f\\u200b-\\u200f\\u202a-\\u202e\\u2060-\\u2069\\ufeff]' then
    raise exception 'El nombre tiene caracteres que no se pueden usar.' using errcode = 'P0001';
  end if;
  if char_length(v) > 80 then raise exception 'El nombre tiene como máximo 80 caracteres.' using errcode = 'P0001'; end if;
  update perfiles set nombre = v where id = auth.uid() and activo;
  if not found then raise exception 'Tu cuenta ya no está activa.' using errcode = '42501'; end if;
end $$;

-- R2, N-21: guarda la ruta de la foto ya subida (o null para quitarla). La ruta tiene que estar en su carpeta.
create function poner_mi_foto(p_ruta text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión de nuevo.' using errcode = '42501'; end if;
  if p_ruta is not null then
    if p_ruta !~ ('^' || auth.uid()::text || '/foto-[0-9]{10,16}\.(webp|png|jpeg)$') then
      raise exception 'Esa foto no es tuya.' using errcode = '42501';
    end if;
    if not exists (select 1 from storage.objects where bucket_id = 'avatares' and name = p_ruta) then
      raise exception 'La foto no se subió. Intenta de nuevo.' using errcode = 'P0001';
    end if;
  end if;
  update perfiles set foto = p_ruta where id = auth.uid() and activo;
  if not found then raise exception 'Tu cuenta ya no está activa.' using errcode = '42501'; end if;
end $$;

revoke all on function cambiar_mi_nombre(text) from public, anon;
revoke all on function poner_mi_foto(text) from public, anon;
grant execute on function cambiar_mi_nombre(text) to authenticated;
grant execute on function poner_mi_foto(text) to authenticated;

-- Bucket privado: máximo 1 MB por archivo y solo imágenes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', false, 1048576, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Cuántos archivos subió quien llama (máximo 20 por persona, para no llenar el plan gratis).
create function fotos_subidas() returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from storage.objects where bucket_id = 'avatares' and name like auth.uid()::text || '/%'
$$;
revoke all on function fotos_subidas() from public, anon;
grant execute on function fotos_subidas() to authenticated;

-- S-18: cada uno ve las fotos que hoy están puestas en un perfil que puede ver, más las de su carpeta.
-- Las quitadas o cambiadas no las ve nadie más. Sube solo a su carpeta, con nombre nuevo y hasta 20 archivos.
-- No hay política para cambiar ni borrar archivos: quitar la foto pone perfiles.foto en null.
create policy avatares_ver on storage.objects for select to authenticated
  using (
    bucket_id = 'avatares' and (es_admin() or es_staff())
    and (name like auth.uid()::text || '/%' or exists (select 1 from public.perfiles p where p.foto = name))
  );
create policy avatares_subir on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatares'
    and name ~ ('^' || auth.uid()::text || '/foto-[0-9]{10,16}\.(webp|png|jpeg)$')
    and exists (select 1 from public.perfiles where id = auth.uid() and activo)
    and fotos_subidas() < 20
  );

-- Un administrador puede quitar la foto de cualquiera (por ejemplo, una inapropiada).
create function quitar_foto_de(p_usuario uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo un administrador puede quitar la foto de otra persona.' using errcode = '42501'; end if;
  update perfiles set foto = null where id = p_usuario;
end $$;
revoke all on function quitar_foto_de(uuid) from public, anon;
grant execute on function quitar_foto_de(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Spec 09 (migración 016): posición de los lugares en el mapa 3D del campus.
-- ---------------------------------------------------------------------------------------------

-- H-30.b, H-30.c, H-30.e: solo administradores, a 1,5 km o menos del centro del campus. Con null se quita del mapa.
create function ubicar_lugar(p_lugar text, p_lat double precision, p_lng double precision) returns void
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

-- S-30: puntos de OpenStreetMap («Teatro Casa Blanca» y «Teatro Calderón de la Barca»). Los demás, sin ubicar.
update lugares set lat = -0.19677, lng = -78.43511 where nombre = 'Casa Blanca' and lat is null;
update lugares set lat = -0.19599, lng = -78.43607 where nombre = 'Teatro Calderón de la Barca' and lat is null;

-- ---------------------------------------------------------------------------------------------
-- Migración 019 (spec 15)
-- ---------------------------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------------------------
-- Migración 020 (spec 16)
-- ---------------------------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------------------------
-- Migración 021 (spec 18)
-- ---------------------------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------------------------
-- Migración 022 (spec 18, ajustes de la revisión adversarial)
-- ---------------------------------------------------------------------------------------------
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
