-- Pruebas de RLS de supabase/schema.sql en un PostgreSQL local (sin Supabase).
-- Simula lo mínimo de Supabase: el esquema `auth`, `auth.uid()` y los roles `anon` y `authenticated`.
-- Cómo correrlas: ver supabase/pruebas/LEEME.md. Cada bloque falla con un error si la regla no se cumple.
\set ON_ERROR_STOP on

create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;

\i supabase/schema.sql

-- Datos de ejemplo (como superusuario, que se salta RLS).
insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000a001'), -- master
  ('00000000-0000-0000-0000-00000000a002'), -- Carla (admin)
  ('00000000-0000-0000-0000-00000000b001'), -- Ana (staff)
  ('00000000-0000-0000-0000-00000000b002'), -- Luis (staff)
  ('00000000-0000-0000-0000-00000000b003'); -- Mía (staff)
insert into perfiles (id, nombre, correo, telefono, perfil, master) values
  ('00000000-0000-0000-0000-00000000a001', 'Administrador master', 'master@usfq.edu.ec', '0990000000', 'admin', true),
  ('00000000-0000-0000-0000-00000000a002', 'Carla Ruiz', 'carla.ruiz@usfq.edu.ec', '0994444444', 'admin', false),
  ('00000000-0000-0000-0000-00000000b001', 'Ana Torres', 'ana.torres@estud.usfq.edu.ec', '0991111111', 'staff', false),
  ('00000000-0000-0000-0000-00000000b002', 'Luis Vega', 'luis.vega@estud.usfq.edu.ec', '0992222222', 'staff', false),
  ('00000000-0000-0000-0000-00000000b003', 'Mía Salazar', 'mia.salazar@estud.usfq.edu.ec', '0993333333', 'staff', false);
insert into lugares (id, nombre) values
  ('00000000-0000-0000-0000-0000000000c1', 'Casa Blanca'),
  ('00000000-0000-0000-0000-0000000000c2', 'Salón Azul');
-- t1: de Ana. t2: compartida Ana y Luis. t3: urgente abierta. t4: de Mía. t5: vencida de Luis.
insert into tareas (id, titulo, lugar_id, vence, urgente) values
  ('00000000-0000-0000-0000-0000000000d1', 'Armar el registro de asistentes', '00000000-0000-0000-0000-0000000000c1', now() + interval '2 hours', false),
  ('00000000-0000-0000-0000-0000000000d2', 'Revisar luces y sonido', '00000000-0000-0000-0000-0000000000c2', now() + interval '3 hours', false),
  ('00000000-0000-0000-0000-0000000000d3', 'Reponer agua en el teatro', '00000000-0000-0000-0000-0000000000c2', now() + interval '3 hours', true),
  ('00000000-0000-0000-0000-0000000000d4', 'Probar el proyector', '00000000-0000-0000-0000-0000000000c2', now() + interval '3 hours', false),
  ('00000000-0000-0000-0000-0000000000d5', 'Entregar camisetas del staff', '00000000-0000-0000-0000-0000000000c2', now() - interval '1 hour', false);
insert into pasos (id, tarea_id, orden, texto) values
  ('00000000-0000-0000-0000-0000000001a1', '00000000-0000-0000-0000-0000000000d1', 1, 'Colocar las mesas'),
  ('00000000-0000-0000-0000-0000000001a2', '00000000-0000-0000-0000-0000000000d1', 2, 'Imprimir las listas'),
  ('00000000-0000-0000-0000-0000000001b1', '00000000-0000-0000-0000-0000000000d2', 1, 'Probar micrófonos'),
  ('00000000-0000-0000-0000-0000000001c1', '00000000-0000-0000-0000-0000000000d3', 1, 'Llevar las botellas'),
  ('00000000-0000-0000-0000-0000000001d1', '00000000-0000-0000-0000-0000000000d4', 1, 'Conectar el cable'),
  ('00000000-0000-0000-0000-0000000001e1', '00000000-0000-0000-0000-0000000000d5', 1, 'Contar las camisetas');
insert into tarea_responsables (tarea_id, usuario_id) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-00000000b001'),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-00000000b001'),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-00000000b002'),
  ('00000000-0000-0000-0000-0000000000d4', '00000000-0000-0000-0000-00000000b003'),
  ('00000000-0000-0000-0000-0000000000d5', '00000000-0000-0000-0000-00000000b002');

-- Ayuda: ejecutar una consulta como un usuario y comprobar el resultado.
create function pg_temp.como(p_uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_uid, true);
  execute 'set local role authenticated';
end $$;

-- Cada prueba corre en su propia transacción y se deshace.
-- Los errores propios de las pruebas empiezan con «FALLO:» para no confundirlos con los que
-- lanza la base de datos a propósito (P0001, 42501, check_violation).
\echo '--- R24 · el staff solo ve sus tareas y las urgentes abiertas'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000b001');
do $$ declare n int; begin
  select count(*) into n from tareas;
  if n <> 3 then raise exception 'FALLO: Ana debería ver 3 tareas (d1, d2 y la urgente d3) y ve %', n; end if;
  if exists (select 1 from tareas where id in ('00000000-0000-0000-0000-0000000000d4', '00000000-0000-0000-0000-0000000000d5')) then
    raise exception 'FALLO: Ana ve tareas de otras personas'; end if;
end $$; rollback;

\echo '--- R24 · un administrador ve todas'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000a002');
do $$ declare n int; begin select count(*) into n from tareas; if n <> 5 then raise exception 'FALLO: Carla debería ver 5 y ve %', n; end if; end $$; rollback;

\echo '--- R17 · la urgente deja de ser abierta cuando tiene responsables'
begin;
insert into tarea_responsables values ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-00000000b003');
select pg_temp.como('00000000-0000-0000-0000-00000000b001');
do $$ begin if exists (select 1 from tareas where id = '00000000-0000-0000-0000-0000000000d3') then raise exception 'FALLO: Ana ve una urgente que ya tiene dueña'; end if; end $$; rollback;

\echo '--- R26 · el staff ve el teléfono de sus compañeros de tarea y de nadie más'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000b001');
do $$ declare n int; begin
  select count(*) into n from perfiles;
  if n <> 2 then raise exception 'FALLO: Ana debería ver su perfil y el de Luis (2) y ve %', n; end if;
  if exists (select 1 from perfiles where nombre = 'Mía Salazar') then raise exception 'FALLO: Ana ve a Mía, con quien no comparte tarea'; end if;
end $$; rollback;

\echo '--- R2 · el staff no crea usuarios ni tareas ni lugares'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000b001');
do $$ begin
  begin insert into tareas (titulo, lugar_id, vence) values ('x', '00000000-0000-0000-0000-0000000000c1', now()); raise exception 'FALLO: Ana creó una tarea';
  exception when insufficient_privilege then null; end;
end $$; rollback;
begin; select pg_temp.como('00000000-0000-0000-0000-00000000b001');
do $$ begin
  begin insert into lugares (nombre) values ('Patio'); raise exception 'FALLO: Ana creó un lugar';
  exception when insufficient_privilege then null; end;
end $$; rollback;
begin; select pg_temp.como('00000000-0000-0000-0000-00000000b001');
do $$ begin
  begin insert into auth.users values ('00000000-0000-0000-0000-00000000ffff'); exception when others then null; end;
  begin insert into perfiles (id, nombre, correo, telefono, perfil) values ('00000000-0000-0000-0000-00000000b001', 'x', 'x@x.com', '0990000001', 'admin'); raise exception 'FALLO: Ana creó un perfil';
  exception when insufficient_privilege then null; end;
end $$; rollback;

\echo '--- R2 · el staff no se vuelve administrador cambiando su perfil'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000b001');
do $$ declare n int; begin
  update perfiles set perfil = 'admin' where id = '00000000-0000-0000-0000-00000000b001';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: Ana cambió su propio perfil a admin'; end if;
end $$; rollback;

\echo '--- Un administrador crea tarea, pasos y responsables'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000a002');
do $$ declare t uuid; begin
  insert into tareas (titulo, lugar_id, vence) values ('Recibir las cajas', '00000000-0000-0000-0000-0000000000c2', now() + interval '1 day') returning id into t;
  insert into pasos (tarea_id, orden, texto) values (t, 1, 'Contar las cajas');
  insert into tarea_responsables values (t, '00000000-0000-0000-0000-00000000b001');
end $$; rollback;

\echo '--- R7 · el título no puede estar vacío'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000a002');
do $$ begin
  begin insert into tareas (titulo, lugar_id, vence) values ('   ', '00000000-0000-0000-0000-0000000000c2', now()); raise exception 'FALLO: se guardó una tarea sin título';
  exception when check_violation then null; end;
end $$; rollback;

\echo '--- R10 · el primer paso pone la tarea en ejecución y registra quién'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000b001');
select marcar_paso('00000000-0000-0000-0000-0000000001a1', true);
do $$ begin
  if (select ejecuta_por from tareas where id = '00000000-0000-0000-0000-0000000000d1') is distinct from '00000000-0000-0000-0000-00000000b001'
  then raise exception 'FALLO: ejecuta_por no quedó en Ana'; end if;
end $$; rollback;

\echo '--- R11 · no se marcan pasos de otra tarea teniendo una en ejecución'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000b001');
select marcar_paso('00000000-0000-0000-0000-0000000001a1', true);
do $$ begin
  begin perform marcar_paso('00000000-0000-0000-0000-0000000001b1', true); raise exception 'FALLO: Ana marcó un paso de otra tarea';
  exception when sqlstate 'P0001' then if position('FALLO:' in sqlerrm) = 1 then raise; end if; end;
end $$; rollback;

\echo '--- R16 · otro responsable no puede marcar una tarea que ya ejecutan'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000b001');
select marcar_paso('00000000-0000-0000-0000-0000000001b1', true);
reset role; select pg_temp.como('00000000-0000-0000-0000-00000000b002');
do $$ begin
  begin perform marcar_paso('00000000-0000-0000-0000-0000000001b1', false); raise exception 'FALLO: Luis marcó una tarea que ejecuta Ana';
  exception when sqlstate 'P0001' then if position('FALLO:' in sqlerrm) = 1 then raise; end if; end;
end $$; rollback;

\echo '--- R20 · una vencida no se puede marcar'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000b002');
do $$ begin
  begin perform marcar_paso('00000000-0000-0000-0000-0000000001e1', true); raise exception 'FALLO: Luis marcó una vencida';
  exception when sqlstate 'P0001' then if position('FALLO:' in sqlerrm) = 1 then raise; end if; end;
end $$; rollback;

\echo '--- R24 · no se marca una tarea ajena'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000b001');
do $$ begin
  begin perform marcar_paso('00000000-0000-0000-0000-0000000001d1', true); raise exception 'FALLO: Ana marcó la tarea de Mía';
  exception when insufficient_privilege then null; end;
end $$; rollback;

\echo '--- R14 · no finaliza con pasos sin marcar; finaliza con todos y queda su nombre'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000b001');
select marcar_paso('00000000-0000-0000-0000-0000000001a1', true);
do $$ begin
  begin perform finalizar_tarea('00000000-0000-0000-0000-0000000000d1', ''); raise exception 'FALLO: finalizó con un paso sin marcar';
  exception when sqlstate 'P0001' then if position('FALLO:' in sqlerrm) = 1 then raise; end if; end;
end $$;
select marcar_paso('00000000-0000-0000-0000-0000000001a2', true);
select finalizar_tarea('00000000-0000-0000-0000-0000000000d1', 'Faltó una mesa.');
do $$ begin
  if (select completada_por from tareas where id = '00000000-0000-0000-0000-0000000000d1') is distinct from '00000000-0000-0000-0000-00000000b001'
  then raise exception 'FALLO: completada_por no quedó en Ana'; end if;
end $$; rollback;

\echo '--- R12 · un administrador no cambia una tarea en ejecución'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000b001');
select marcar_paso('00000000-0000-0000-0000-0000000001a1', true);
reset role; select pg_temp.como('00000000-0000-0000-0000-00000000a002');
do $$ declare n int; begin
  update tareas set titulo = 'Cambiado' where id = '00000000-0000-0000-0000-0000000000d1';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: Carla editó una tarea en ejecución'; end if;
end $$; rollback;

\echo '--- R23 · una completada no se edita ni se borra'
begin; update tareas set completada_por = '00000000-0000-0000-0000-00000000b003' where id = '00000000-0000-0000-0000-0000000000d4';
select pg_temp.como('00000000-0000-0000-0000-00000000a002');
do $$ declare n int; begin
  update tareas set eliminada = true where id = '00000000-0000-0000-0000-0000000000d4';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: Carla ocultó una completada'; end if;
  begin delete from tareas where id = '00000000-0000-0000-0000-0000000000d4'; raise exception 'FALLO: Carla borró una tarea';
  exception when insufficient_privilege then null; end;
end $$; rollback;

\echo '--- R13 · dos administradores no editan la misma tarea a la vez'
begin; update tareas set en_edicion_por = '00000000-0000-0000-0000-00000000a002' where id = '00000000-0000-0000-0000-0000000000d2';
select pg_temp.como('00000000-0000-0000-0000-00000000a001');
do $$ declare n int; begin
  update tareas set titulo = 'Cambiado por el master' where id = '00000000-0000-0000-0000-0000000000d2';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FALLO: el master editó una tarea que edita Carla'; end if;
end $$; rollback;

\echo '--- R20 · una vencida sí la puede cambiar un administrador (cambiar fecha)'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000a002');
do $$ declare n int; begin
  update tareas set vence = now() + interval '1 day' where id = '00000000-0000-0000-0000-0000000000d5';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FALLO: Carla no pudo cambiar la fecha de una vencida'; end if;
end $$; rollback;

\echo '--- C-08 · nadie borra usuarios'
begin; select pg_temp.como('00000000-0000-0000-0000-00000000a001');
do $$ begin
  begin delete from perfiles where id = '00000000-0000-0000-0000-00000000b003'; raise exception 'FALLO: el master borró un perfil';
  exception when insufficient_privilege then null; end;
end $$; rollback;

\echo '--- La clave pública sin sesión (anon) no ve nada'
begin; set local role anon;
do $$ begin
  begin perform 1 from tareas; raise exception 'FALLO: anon leyó tareas';
  exception when insufficient_privilege then null; end;
end $$; rollback;

\echo 'TODAS LAS PRUEBAS DE RLS PASARON'
