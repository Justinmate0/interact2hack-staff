-- Pruebas de la spec 18 (H-60, H-61) en el Supabase real. Termina con `RESULTADOS: ...`, que deshace todo.
do $$
declare
  v_admin uuid; v_ana uuid; v_luis uuid; v_res text := ''; v_t uuid := gen_random_uuid(); v_c uuid := gen_random_uuid();
  v_r uuid; v_n int; i int;
begin
  select id into v_admin from perfiles where correo = 'master@usfq.edu.ec';
  select id into v_ana from perfiles where correo = 'ana.torres@estud.usfq.edu.ec';
  select id into v_luis from perfiles where correo = 'luis.vega@estud.usfq.edu.ec';
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform guardar_tarea_v2(v_t, 'Reporte 18', 'Casa Blanca', now() + interval '3 hours', false, '[{"texto":"a"}]'::jsonb, array[v_ana], '');
  perform guardar_tarea_v2(v_c, 'Completada 18', 'Casa Blanca', now() + interval '3 hours', false, '[{"texto":"a"}]'::jsonb, array[v_ana], '');
  reset role;
  update tareas set completada_por = v_ana where id = v_c;
  -- Ana reporta en su tarea.
  perform set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin v_r := reportar_problema(v_t, '  Falta   un cable  ');
    select count(*) into v_n from reportes where id = v_r and texto = 'Falta un cable';
    v_res := v_res || case when v_n = 1 then 'OK' else 'FALLO' end || ' Ana reporta y el texto queda limpio' || E'\n';
  exception when others then v_res := v_res || 'FALLO Ana no pudo reportar: ' || sqlerrm || E'\n'; end;
  begin perform reportar_problema(v_t, '   '); v_res := v_res || 'FALLO aceptó texto vacío' || E'\n';
  exception when others then v_res := v_res || 'OK texto vacío rechazado: ' || sqlerrm || E'\n'; end;
  begin perform reportar_problema(v_t, repeat('a', 301)); v_res := v_res || 'FALLO aceptó 301 caracteres' || E'\n';
  exception when others then v_res := v_res || 'OK 301 caracteres rechazado: ' || sqlerrm || E'\n'; end;
  begin perform reportar_problema(v_c, 'Algo'); v_res := v_res || 'FALLO reportó en una completada' || E'\n';
  exception when others then v_res := v_res || 'OK completada rechazada: ' || sqlerrm || E'\n'; end;
  -- Hasta 5 sin ver: ya hay 1, entran 4 más y el sexto no.
  for i in 1..4 loop perform reportar_problema(v_t, 'Aviso ' || i); end loop;
  begin perform reportar_problema(v_t, 'Sexto'); v_res := v_res || 'FALLO aceptó el sexto aviso' || E'\n';
  exception when others then v_res := v_res || 'OK sexto aviso rechazado: ' || sqlerrm || E'\n'; end;
  begin update reportes set texto = 'cambiado'; get diagnostics v_n = row_count;
    v_res := v_res || 'OK update directo sin efecto o rechazado filas=' || v_n || E'\n';
  exception when others then v_res := v_res || 'OK update directo rechazado: ' || sqlerrm || E'\n'; end;
  begin perform marcar_reporte_visto(v_r); v_res := v_res || 'FALLO staff marcó visto' || E'\n';
  exception when others then v_res := v_res || 'OK staff no marca visto (' || sqlstate || ')' || E'\n'; end;
  -- Luis no ve la tarea de Ana ni sus reportes.
  perform set_config('request.jwt.claims', json_build_object('sub', v_luis, 'role', 'authenticated')::text, true);
  begin perform reportar_problema(v_t, 'Intruso'); v_res := v_res || 'FALLO Luis reportó en una tarea ajena' || E'\n';
  exception when others then v_res := v_res || 'OK tarea ajena rechazada (' || sqlstate || ')' || E'\n'; end;
  select count(*) into v_n from reportes;
  v_res := v_res || case when v_n = 0 then 'OK' else 'FALLO' end || ' Luis ve ' || v_n || ' reportes' || E'\n';
  -- El administrador ve todos y marca visto.
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  select count(*) into v_n from reportes where tarea_id = v_t;
  v_res := v_res || case when v_n = 5 then 'OK' else 'FALLO' end || ' el administrador ve ' || v_n || ' reportes' || E'\n';
  begin perform marcar_reporte_visto(v_r);
    select count(*) into v_n from reportes where id = v_r and visto_por = v_admin and visto_en is not null;
    v_res := v_res || case when v_n = 1 then 'OK' else 'FALLO' end || ' el administrador marca visto' || E'\n';
  exception when others then v_res := v_res || 'FALLO marcar visto: ' || sqlerrm || E'\n'; end;
  begin perform marcar_reporte_visto(gen_random_uuid()); v_res := v_res || 'FALLO aceptó un aviso inexistente' || E'\n';
  exception when others then v_res := v_res || 'OK aviso inexistente rechazado: ' || sqlerrm || E'\n'; end;
  reset role;
  -- Con uno visto, Ana puede mandar otro.
  perform set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform reportar_problema(v_t, 'Otro'); v_res := v_res || 'OK al verse uno, entra otro' || E'\n';
  exception when others then v_res := v_res || 'FALLO no entró otro tras ver uno: ' || sqlerrm || E'\n'; end;
  -- Migración 022: si Ana se desactiva, deja de leer sus propios avisos.
  select count(*) into v_n from reportes where autor_id = v_ana;
  v_res := v_res || case when v_n > 0 then 'OK' else 'FALLO' end || ' Ana activa lee sus avisos (' || v_n || ')' || E'\n';
  reset role;
  update perfiles set activo = false where id = v_ana;
  set local role authenticated;
  select count(*) into v_n from reportes;
  v_res := v_res || case when v_n = 0 then 'OK' else 'FALLO' end || ' Ana desactivada ve ' || v_n || ' avisos' || E'\n';
  reset role;
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  set local role anon;
  begin perform reportar_problema(v_t, 'Anon'); v_res := v_res || 'FALLO anon reportó' || E'\n';
  exception when others then v_res := v_res || 'OK anon no reporta: ' || sqlerrm || E'\n'; end;
  begin perform count(*) from reportes; v_res := v_res || 'FALLO anon leyó la tabla' || E'\n';
  exception when others then v_res := v_res || 'OK anon no lee la tabla' || E'\n'; end;
  reset role;
  raise exception 'RESULTADOS:%', E'\n' || v_res;
end $$;
