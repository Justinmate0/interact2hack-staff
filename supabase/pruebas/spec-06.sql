-- Pruebas de la spec 06 (H-21, H-23) en el Supabase real. Simula a un administrador y a un miembro del staff.
-- Termina con un error a propósito, `RESULTADOS: ...`, que deshace todo lo que probó.
do $$
declare
  v_admin uuid; v_staff uuid; v_res text := ''; v_id uuid := gen_random_uuid(); v_n int; v_ind text; v_lug text;
begin
  select id into v_admin from perfiles where correo = 'master@usfq.edu.ec';
  select id into v_staff from perfiles where correo = 'ana.torres@estud.usfq.edu.ec';
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  perform guardar_tarea_v2(v_id, 'Prueba 06', E'\t  Entrada   principal ', now() + interval '2 hours', false, '[{"texto":"a"}]'::jsonb, '{}', '  Llevar cinta  ');
  select t.indicaciones, l.nombre into v_ind, v_lug from tareas t join lugares l on l.id = t.lugar_id where t.id = v_id;
  v_res := v_res || 'H-21.d/H-23.c admin crea lugar e indicaciones: [' || v_lug || '] [' || v_ind || E']\n';
  perform guardar_tarea_v2(gen_random_uuid(), 'Prueba 06b', 'ENTRADA PRINCIPAL', now() + interval '2 hours', false, '[{"texto":"a"}]'::jsonb, '{}', '');
  select count(*) into v_n from lugares where lower(nombre) = 'entrada principal';
  v_res := v_res || 'H-21.c lugares con ese nombre (esperado 1): ' || v_n || E'\n';
  begin
    perform guardar_tarea_v2(gen_random_uuid(), 'x', 'Casa Blanca', now() + interval '2 hours', false, '[{"texto":"a"}]'::jsonb, '{}', repeat('a', 1001));
    v_res := v_res || 'H-23.d FALLO: aceptó 1001' || E'\n';
  exception when others then v_res := v_res || 'H-23.d rechaza 1001: ' || sqlerrm || E'\n'; end;
  begin
    perform guardar_tarea_v2(gen_random_uuid(), 'x', repeat('a', 61), now() + interval '2 hours', false, '[{"texto":"a"}]'::jsonb, '{}', '');
    v_res := v_res || 'H-21.e FALLO: aceptó lugar de 61' || E'\n';
  exception when others then v_res := v_res || 'H-21.e rechaza lugar de 61: ' || sqlerrm || E'\n'; end;
  begin
    insert into lugares (nombre) values (repeat('b', 61));
    v_res := v_res || 'H-21.e FALLO: insert directo de 61 pasó' || E'\n';
  exception when others then v_res := v_res || 'H-21.e insert directo de 61 rechazado: ' || sqlerrm || E'\n'; end;
  perform set_config('request.jwt.claims', json_build_object('sub', v_staff, 'role', 'authenticated')::text, true);
  begin
    perform guardar_tarea_v2(gen_random_uuid(), 'x', 'Lugar de staff', now() + interval '2 hours', false, '[{"texto":"a"}]'::jsonb, '{}', '');
    v_res := v_res || 'H-21.f FALLO: staff creó tarea y lugar' || E'\n';
  exception when others then v_res := v_res || 'H-21.f staff rechazado: ' || sqlerrm || E'\n'; end;
  begin
    insert into lugares (nombre) values ('Lugar directo de staff');
    v_res := v_res || 'H-21.f FALLO: staff insertó un lugar directo' || E'\n';
  exception when others then v_res := v_res || 'H-21.f staff no inserta lugares directo: ' || sqlerrm || E'\n'; end;
  raise exception 'RESULTADOS:%', E'\n' || v_res;
end $$;
