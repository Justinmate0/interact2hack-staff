-- Pruebas de la spec 16 (H-54.d) en el Supabase real. Termina con `RESULTADOS: ...`, que deshace todo.
do $$
declare
  v_admin uuid; v_carla uuid; v_ana uuid; v_res text := ''; v_t uuid := gen_random_uuid(); v_p text;
begin
  select id into v_admin from perfiles where correo = 'master@usfq.edu.ec';
  select id into v_carla from perfiles where correo = 'carla.ruiz@usfq.edu.ec';
  select id into v_ana from perfiles where correo = 'ana.torres@estud.usfq.edu.ec';
  -- El administrador crea una tarea con prioridad alta.
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    perform guardar_tarea_v3(v_t, 'Prioridad 16', 'Casa Blanca', now() + interval '3 hours', false, '[{"texto":"a"}]'::jsonb, array[v_ana], '', 'alta');
    select prioridad into v_p from tareas where id = v_t;
    v_res := v_res || case when v_p = 'alta' then 'OK' else 'FALLO' end || ' admin guarda con prioridad alta: ' || coalesce(v_p, 'null') || E'\n';
  exception when others then v_res := v_res || 'FALLO admin no guardó: ' || sqlerrm || E'\n'; end;
  -- Prioridad inválida o nula.
  begin perform guardar_tarea_v3(v_t, 'Prioridad 16', 'Casa Blanca', now() + interval '3 hours', false, '[{"texto":"a"}]'::jsonb, array[v_ana], '', 'urgente');
    v_res := v_res || 'FALLO aceptó prioridad «urgente»' || E'\n';
  exception when others then v_res := v_res || 'OK prioridad «urgente» rechazada: ' || sqlerrm || E'\n'; end;
  begin perform guardar_tarea_v3(v_t, 'Prioridad 16', 'Casa Blanca', now() + interval '3 hours', false, '[{"texto":"a"}]'::jsonb, array[v_ana], '', null);
    v_res := v_res || 'FALLO aceptó prioridad nula' || E'\n';
  exception when others then v_res := v_res || 'OK prioridad nula rechazada: ' || sqlerrm || E'\n'; end;
  -- Con la tarea tomada por otro administrador (R13), no cambia nada.
  perform set_config('request.jwt.claims', json_build_object('sub', v_carla, 'role', 'authenticated')::text, true);
  perform tomar_edicion(v_t);
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  begin perform guardar_tarea_v3(v_t, 'Prioridad 16', 'Casa Blanca', now() + interval '3 hours', false, '[{"texto":"a"}]'::jsonb, array[v_ana], '', 'baja');
    v_res := v_res || 'FALLO guardó con la tarea en edición por otro administrador' || E'\n';
  exception when others then v_res := v_res || 'OK candado de otro administrador: ' || sqlerrm || E'\n'; end;
  select prioridad into v_p from tareas where id = v_t;
  v_res := v_res || case when v_p = 'alta' then 'OK' else 'FALLO' end || ' la prioridad sigue en: ' || coalesce(v_p, 'null') || E'\n';
  -- Staff no guarda ni escribe la columna directo.
  perform set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);
  begin perform guardar_tarea_v3(v_t, 'Prioridad 16', 'Casa Blanca', now() + interval '3 hours', false, '[{"texto":"a"}]'::jsonb, array[v_ana], '', 'baja');
    v_res := v_res || 'FALLO staff guardó' || E'\n';
  exception when others then v_res := v_res || 'OK staff no guarda (' || sqlstate || '): ' || sqlerrm || E'\n'; end;
  begin update tareas set prioridad = 'baja' where id = v_t;
    v_res := v_res || 'FALLO update directo de staff no dio error' || E'\n';
  exception when others then v_res := v_res || 'OK update directo rechazado: ' || sqlerrm || E'\n'; end;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  set local role anon;
  begin perform guardar_tarea_v3(v_t, 'x', 'Casa Blanca', now() + interval '3 hours', false, '[{"texto":"a"}]'::jsonb, array[]::uuid[], '', 'alta');
    v_res := v_res || 'FALLO anon guardó' || E'\n';
  exception when others then v_res := v_res || 'OK anon no guarda: ' || sqlerrm || E'\n'; end;
  reset role;
  raise exception 'RESULTADOS:%', E'\n' || v_res;
end $$;
