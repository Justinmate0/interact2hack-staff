-- Pruebas de la spec 07 (H-24, H-25) en el Supabase real. Termina con `RESULTADOS: ...`, que deshace todo.
do $$
declare
  v_admin uuid; v_ana uuid; v_luis uuid; v_res text := ''; v_t uuid := gen_random_uuid(); v_v uuid := gen_random_uuid();
  v_p1 uuid; v_p2 uuid; v_vp uuid; v_txt text; v_n int;
begin
  select id into v_admin from perfiles where correo = 'master@usfq.edu.ec';
  select id into v_ana from perfiles where correo = 'ana.torres@estud.usfq.edu.ec';
  select id into v_luis from perfiles where correo = 'luis.vega@estud.usfq.edu.ec';
  -- El administrador crea dos tareas para Ana y Luis.
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform guardar_tarea_v2(v_t, 'Atrasada 07', 'Casa Blanca', now() + interval '2 hours', false, '[{"texto":"a"},{"texto":"b"}]'::jsonb, array[v_ana, v_luis], '');
  perform guardar_tarea_v2(v_v, 'Vencida 07', 'Casa Blanca', now() + interval '2 hours', false, '[{"texto":"a"}]'::jsonb, array[v_ana], '');
  reset role;
  select id into v_p1 from pasos where tarea_id = v_t and orden = 1;
  select id into v_p2 from pasos where tarea_id = v_t and orden = 2;
  select id into v_vp from pasos where tarea_id = v_v and orden = 1;
  -- Ana empieza la primera antes de la hora.
  perform set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform marcar_paso(v_p1, true);
  reset role;
  -- Pasa la hora límite de las dos.
  update tareas set vence = now() - interval '5 minutes' where id in (v_t, v_v);
  -- H-24.a Ana sigue y finaliza la atrasada.
  set local role authenticated;
  begin perform marcar_paso(v_p2, true); v_res := v_res || 'H-24.a Ana marca otro paso de la atrasada: OK' || E'\n';
  exception when others then v_res := v_res || 'H-24.a FALLO: ' || sqlerrm || E'\n'; end;
  -- H-24.b la vencida sin empezar sigue bloqueada.
  begin perform marcar_paso(v_vp, true); v_res := v_res || 'H-24.b FALLO: marcó una vencida sin empezar' || E'\n';
  exception when others then v_res := v_res || 'H-24.b vencida sin empezar rechazada: ' || sqlerrm || E'\n'; end;
  -- H-24.c/H-24.d Luis no puede tocar la atrasada de Ana.
  perform set_config('request.jwt.claims', json_build_object('sub', v_luis, 'role', 'authenticated')::text, true);
  begin perform marcar_paso(v_p1, false); v_res := v_res || 'H-24.d FALLO: Luis tocó la atrasada' || E'\n';
  exception when others then v_res := v_res || 'H-24.d Luis rechazado: ' || sqlerrm || E'\n'; end;
  begin perform finalizar_tarea(v_t, ''); v_res := v_res || 'H-24.d FALLO: Luis finalizó' || E'\n';
  exception when others then v_res := v_res || 'H-24.d Luis no finaliza: ' || sqlerrm || E'\n'; end;
  perform set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);
  begin perform finalizar_tarea(v_t, 'Listo tarde'); v_res := v_res || 'H-24.g Ana finaliza la atrasada: OK' || E'\n';
  exception when others then v_res := v_res || 'H-24.g FALLO: ' || sqlerrm || E'\n'; end;
  -- H-25.f el staff no reabre.
  begin perform reabrir_tarea(v_t, now() + interval '3 hours', ''); v_res := v_res || 'H-25.f FALLO: staff reabrió' || E'\n';
  exception when others then v_res := v_res || 'H-25.f staff no reabre: ' || sqlerrm || E'\n'; end;
  -- H-25 el administrador reabre.
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  begin perform reabrir_tarea(v_v, now() + interval '3 hours', ''); v_res := v_res || 'H-25.g FALLO: reabrió una no completada' || E'\n';
  exception when others then v_res := v_res || 'H-25.g no completada rechazada: ' || sqlerrm || E'\n'; end;
  begin perform reabrir_tarea(v_t, now() - interval '1 minute', ''); v_res := v_res || 'H-25.b FALLO: aceptó fecha pasada' || E'\n';
  exception when others then v_res := v_res || 'H-25.b fecha pasada rechazada: ' || sqlerrm || E'\n'; end;
  perform reabrir_tarea(v_t, now() + interval '3 hours', 'Revisar que esté pegado');
  select indicaciones || ' | obs=' || observaciones || ' | veces=' || reabierta_veces || ' | completada=' || coalesce(completada_por::text, 'null')
    into v_txt from tareas where id = v_t;
  select count(*) into v_n from pasos where tarea_id = v_t and hecho and not quitado;
  v_res := v_res || 'H-25.c/d reabierta: ' || v_txt || ' | pasos marcados=' || v_n || E'\n';
  raise exception 'RESULTADOS:%', E'\n' || v_res;
end $$;

-- Correcciones de la revisión adversarial (migración 013). Cada línea dice OK o FALLO.
do $$
declare
  v_admin uuid; v_ana uuid; v_luis uuid; v_res text := ''; v_a uuid := gen_random_uuid(); v_b uuid := gen_random_uuid();
  v_c uuid := gen_random_uuid(); v_a1 uuid; v_a2 uuid; v_b1 uuid; v_c1 uuid; v_n int; v_txt text;
begin
  select id into v_admin from perfiles where correo = 'master@usfq.edu.ec';
  select id into v_ana from perfiles where correo = 'ana.torres@estud.usfq.edu.ec';
  select id into v_luis from perfiles where correo = 'luis.vega@estud.usfq.edu.ec';
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform guardar_tarea_v2(v_a, 'A 07', 'Casa Blanca', now() + interval '2 hours', false, '[{"texto":"a"},{"texto":"b"}]'::jsonb, array[v_ana, v_luis], '');
  perform guardar_tarea_v2(v_b, 'B 07', 'Casa Blanca', now() + interval '2 hours', false, '[{"texto":"x"},{"texto":"y"}]'::jsonb, array[v_ana], '');
  perform guardar_tarea_v2(v_c, 'C 07', 'Casa Blanca', now() + interval '2 hours', false, '[{"texto":"z"}]'::jsonb, array[v_ana, v_luis], '');
  reset role;
  select id into v_a1 from pasos where tarea_id = v_a and orden = 1 and not quitado;
  select id into v_a2 from pasos where tarea_id = v_a and orden = 2 and not quitado;
  select id into v_b1 from pasos where tarea_id = v_b and orden = 1 and not quitado;
  select id into v_c1 from pasos where tarea_id = v_c and orden = 1 and not quitado;
  perform set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform marcar_paso(v_a1, true);
  reset role;
  update tareas set vence = now() - interval '5 minutes' where id = v_a; -- A queda atrasada
  set local role authenticated;
  -- Desmarcar el único paso de la atrasada: rechazado.
  begin perform marcar_paso(v_a1, false); v_res := v_res || 'FALLO desmarcar último paso' || E'\n';
  exception when others then v_res := v_res || 'OK desmarcar último paso rechazado: ' || sqlerrm || E'\n'; end;
  -- Observaciones: Ana sí, Luis no (con el mensaje de atrasada).
  begin perform guardar_observaciones(v_a, 'nota'); v_res := v_res || 'OK Ana guarda observaciones en su atrasada' || E'\n';
  exception when others then v_res := v_res || 'FALLO Ana obs: ' || sqlerrm || E'\n'; end;
  perform set_config('request.jwt.claims', json_build_object('sub', v_luis, 'role', 'authenticated')::text, true);
  begin perform guardar_observaciones(v_a, 'x'); v_res := v_res || 'FALLO Luis guardó obs' || E'\n';
  exception when others then v_res := v_res || case when sqlerrm like 'Está atrasada%' then 'OK' else 'FALLO' end || ' Luis obs rechazado: ' || sqlerrm || E'\n'; end;
  perform set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);
  -- H-24.h con A atrasada, Ana empieza B.
  begin perform marcar_paso(v_b1, true); v_res := v_res || 'OK H-24.h Ana empieza B con A atrasada' || E'\n';
  exception when others then v_res := v_res || 'FALLO H-24.h: ' || sqlerrm || E'\n'; end;
  -- R11 sigue para marcar A mientras B está en ejecución.
  begin perform marcar_paso(v_a2, true); v_res := v_res || 'FALLO marcó A con B en ejecución' || E'\n';
  exception when others then v_res := v_res || 'OK R11 bloquea marcar A: ' || sqlerrm || E'\n'; end;
  reset role;
  update pasos set hecho = true where id = v_a2; -- simula que A ya tenía todo marcado
  set local role authenticated;
  -- Finalizar A completa aunque B esté en ejecución.
  begin perform finalizar_tarea(v_a, 'nota'); v_res := v_res || 'OK finaliza atrasada completa con B en ejecución' || E'\n';
  exception when others then v_res := v_res || 'FALLO finalizar A: ' || sqlerrm || E'\n'; end;
  -- Candado de edición: con un administrador cambiando la fecha de una atrasada, Ana no marca.
  reset role;
  update pasos set hecho = false where tarea_id = v_b;
  perform set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform marcar_paso(v_c1, true);
  reset role;
  update tareas set vence = now() - interval '5 minutes', en_edicion_por = v_admin, en_edicion_desde = now() where id = v_c;
  set local role authenticated;
  begin perform marcar_paso(v_c1, true); v_res := v_res || 'FALLO marcó con candado de edición' || E'\n';
  exception when others then v_res := v_res || 'OK con candado de edición no marca: ' || sqlerrm || E'\n'; end;
  -- H-24.f el administrador le cambia la fecha a la atrasada: queda pendiente y conserva el paso.
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    perform guardar_tarea_v2(v_c, 'C 07', 'Casa Blanca', now() + interval '3 hours', false, '[{"texto":"z","hecho":true}]'::jsonb, array[v_ana, v_luis], '');
    reset role;
    select count(*) into v_n from pasos where tarea_id = v_c and hecho and not quitado;
    select coalesce(ejecuta_por::text, 'null') into v_txt from tareas where id = v_c;
    v_res := v_res || case when v_n = 1 then 'OK' else 'FALLO' end || ' H-24.f nueva fecha conserva pasos=' || v_n || ' ejecuta_por=' || v_txt || E'\n';
  exception when others then reset role; v_res := v_res || 'FALLO H-24.f: ' || sqlerrm || E'\n'; end;
  -- Reabrir A con Luis desactivado: sale de responsables y queda quién la completó.
  update perfiles set activo = false where id = v_luis;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform reabrir_tarea(v_a, now() + interval '3 hours', E'\n\n');
  reset role;
  select count(*) into v_n from tarea_responsables where tarea_id = v_a and not quitado and usuario_id = v_luis;
  v_res := v_res || case when v_n = 0 then 'OK' else 'FALLO' end || ' Luis desactivado sale al reabrir' || E'\n';
  select count(*) into v_n from tareas where id = v_a and completada_antes_por = v_ana and indicaciones = '';
  v_res := v_res || case when v_n = 1 then 'OK' else 'FALLO' end || ' queda completada_antes_por y la aclaración vacía no se agrega' || E'\n';
  raise exception 'RESULTADOS:%', E'\n' || v_res;
end $$;
