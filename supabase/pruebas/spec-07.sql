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
