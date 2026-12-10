-- Pruebas de RLS y funciones en el Supabase real (proyecto interact2hack-staff), con las cuentas de ejemplo.
-- Se corren en el editor SQL de Supabase o con la herramienta execute_sql. No dejan datos: terminan con un error
-- a propósito que trae los resultados en el mensaje, y eso deshace todo lo que cambiaron.
-- Simulan a cada persona con `set local role authenticated` y su id en `request.jwt.claims`.
-- Esto prueba las políticas y las funciones. NO prueba Auth ni PostgREST (para eso: rls-real.mjs).

create or replace function pg_temp.como(p_correo text) returns void language plpgsql as $$
declare v_id uuid;
begin
  execute 'reset role';
  select id into v_id from public.perfiles where correo = p_correo;
  perform set_config('request.jwt.claims', json_build_object('sub', v_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

create or replace function pg_temp.pruebas() returns text[] language plpgsql as $$
declare
  r text[] := '{}';
  n int; ta uuid; tl uuid; tp uuid; p1 uuid; pl uuid;
begin
  perform pg_temp.como('ana.torres@estud.usfq.edu.ec');
  select count(*) into n from tareas; r := array_append(r, format('R24 Ana ve %s tareas (esperado 3: 2 suyas + 1 urgente)', n));
  select count(*) into n from tareas where titulo = 'Decorar el patio'; r := array_append(r, format('R24 Ana ve la tarea ajena: %s (esperado 0)', n));
  select count(*) into n from perfiles; r := array_append(r, format('R26 Ana ve %s perfiles (esperado 2: ella y Luis)', n));
  perform pg_temp.como('pablo.mena@estud.usfq.edu.ec');
  select count(*) into n from tareas; r := array_append(r, format('R24 Pablo ve %s tareas (esperado 1: la urgente)', n));
  perform pg_temp.como('carla.ruiz@usfq.edu.ec');
  select count(*) into n from tareas; r := array_append(r, format('R24 Admin ve %s tareas (esperado 5)', n));
  select count(*) into n from perfiles; r := array_append(r, format('Admin ve %s perfiles (esperado 6)', n));

  perform pg_temp.como('ana.torres@estud.usfq.edu.ec');
  begin update tareas set titulo = 'hack'; r := array_append(r, 'FALLO: staff pudo hacer update directo'); exception when others then r := array_append(r, 'H-19.b update directo rechazado: ok'); end;
  begin insert into lugares (nombre) values ('Hack'); r := array_append(r, 'FALLO: staff creo un lugar'); exception when others then r := array_append(r, 'R8 staff no crea lugares: ok'); end;
  begin update perfiles set perfil = 'admin'; r := array_append(r, 'FALLO: staff cambio perfil'); exception when others then r := array_append(r, 'R1 staff no cambia perfiles: ok'); end;
  begin perform guardar_tarea(gen_random_uuid(), 'x', 'Casa Blanca', now() + interval '1 hour', false, '[{"texto":"a"}]', '{}'); r := array_append(r, 'FALLO: staff creo tarea'); exception when others then r := array_append(r, 'H-19 staff no crea tareas: ok'); end;

  select id into ta from tareas where titulo = 'Armar el registro de asistentes';
  select id into tl from tareas where titulo = 'Revisar luces y sonido';
  select id into p1 from pasos where tarea_id = ta and orden = 1;
  select id into pl from pasos where tarea_id = tl and orden = 1;
  perform marcar_paso(p1, true);
  r := array_append(r, 'H-17.b Ana marco un paso: ok');
  begin perform marcar_paso(pl, true); r := array_append(r, 'FALLO: R11 no se aplico'); exception when others then r := array_append(r, 'H-19.d R11: ' || sqlerrm); end;
  begin perform finalizar_tarea(ta, ''); r := array_append(r, 'FALLO: finalizo con pasos sin marcar'); exception when others then r := array_append(r, 'R14: ' || sqlerrm); end;
  perform pg_temp.como('luis.vega@estud.usfq.edu.ec');
  begin perform marcar_paso(p1, true); r := array_append(r, 'FALLO: Luis marco la tarea de Ana'); exception when others then r := array_append(r, 'R24 Luis no marca la de Ana: ' || sqlerrm); end;

  perform pg_temp.como('carla.ruiz@usfq.edu.ec');
  begin perform tomar_edicion(ta); r := array_append(r, 'FALLO: edito una en ejecucion'); exception when others then r := array_append(r, 'R12: ' || sqlerrm); end;
  select id into tp from tareas where titulo = 'Decorar el patio';
  perform tomar_edicion(tp);
  r := array_append(r, 'R13 Carla toma el candado: ok');
  perform pg_temp.como('master@usfq.edu.ec');
  begin perform tomar_edicion(tp); r := array_append(r, 'FALLO: dos admins editando'); exception when others then r := array_append(r, 'H-19.c R13: ' || sqlerrm); end;
  perform pg_temp.como('carla.ruiz@usfq.edu.ec');
  perform soltar_edicion(tp);
  perform pg_temp.como('master@usfq.edu.ec');
  perform tomar_edicion(tp); perform soltar_edicion(tp);
  r := array_append(r, 'R13 al soltar, el otro puede: ok');
  perform guardar_tarea(tp, 'Decorar el patio', 'Patio del Da Vinci', now() + interval '3 hours', false, '[{"texto":"Uno"},{"texto":"Dos"},{"texto":"Tres"}]', '{}');
  select count(*) into n from pasos where tarea_id = tp and not quitado; r := array_append(r, format('guardar_tarea deja %s pasos activos (esperado 3)', n));
  perform guardar_tarea(tp, 'Decorar el patio', 'Patio del Da Vinci', now() + interval '3 hours', false, '[{"texto":"Uno"}]', '{}');
  select count(*) into n from pasos where tarea_id = tp and not quitado; r := array_append(r, format('editar deja %s paso activo (esperado 1)', n));
  execute 'reset role';
  select count(*) into n from pasos where tarea_id = tp and quitado; r := array_append(r, format('los quitados quedan guardados: %s (esperado 5: 2 de la semilla + 3 de la primera edición)', n));
  raise exception 'RESULTADOS: %', array_to_string(r, E'\n');
end $$;

begin;
select pg_temp.pruebas();
rollback;
