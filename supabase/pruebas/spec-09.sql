-- Pruebas de la spec 09 (H-30) en el Supabase real. Termina con `RESULTADOS: ...`, que deshace todo.
do $$
declare v_admin uuid; v_ana uuid; v_res text := ''; v_n int;
begin
  select id into v_admin from perfiles where correo = 'master@usfq.edu.ec';
  select id into v_ana from perfiles where correo = 'ana.torres@estud.usfq.edu.ec';
  select count(*) into v_n from lugares where lat is not null;
  v_res := v_res || 'lugares ubicados al inicio=' || v_n || E'\n';
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform ubicar_lugar('Salón Azul', -0.1965, -78.4358); v_res := v_res || 'OK admin ubica Salón Azul dentro del campus' || E'\n';
  exception when others then v_res := v_res || 'FALLO ubicar: ' || sqlerrm || E'\n'; end;
  begin perform ubicar_lugar('Salón Azul', -0.18, -78.43592); v_res := v_res || 'FALLO aceptó fuera del campus' || E'\n';
  exception when others then v_res := v_res || 'OK fuera del campus rechazado: ' || sqlerrm || E'\n'; end;
  begin perform ubicar_lugar('Salón Azul', -0.1965, null); v_res := v_res || 'FALLO aceptó una sola coordenada' || E'\n';
  exception when others then v_res := v_res || 'OK una sola coordenada rechazada: ' || sqlerrm || E'\n'; end;
  begin perform ubicar_lugar('No existe', -0.1965, -78.4358); v_res := v_res || 'FALLO aceptó lugar inexistente' || E'\n';
  exception when others then v_res := v_res || 'OK lugar inexistente rechazado: ' || sqlerrm || E'\n'; end;
  begin perform ubicar_lugar('salón azul', null, null); v_res := v_res || 'OK admin lo quita del mapa (sin importar mayúsculas)' || E'\n';
  exception when others then v_res := v_res || 'FALLO quitar: ' || sqlerrm || E'\n'; end;
  perform set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);
  begin perform ubicar_lugar('Salón Azul', -0.1965, -78.4358); v_res := v_res || 'FALLO staff ubicó' || E'\n';
  exception when others then v_res := v_res || 'OK staff no ubica: ' || sqlerrm || E'\n'; end;
  begin update lugares set lat = 0, lng = 0 where nombre = 'Casa Blanca'; get diagnostics v_n = row_count;
    v_res := v_res || case when v_n = 0 then 'OK' else 'FALLO' end || ' update directo de staff filas=' || v_n || E'\n';
  exception when others then v_res := v_res || 'OK update directo rechazado: ' || sqlerrm || E'\n'; end;
  reset role;
  raise exception 'RESULTADOS:%', E'\n' || v_res;
end $$;
