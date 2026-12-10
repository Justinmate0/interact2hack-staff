-- Pruebas de la spec 08 (H-26, H-28) en el Supabase real. Termina con `RESULTADOS: ...`, que deshace todo.
do $$
declare
  v_ana uuid; v_luis uuid; v_res text := ''; v_n text; v_ruta text; v_otra text;
begin
  select id into v_ana from perfiles where correo = 'ana.torres@estud.usfq.edu.ec';
  select id into v_luis from perfiles where correo = 'luis.vega@estud.usfq.edu.ec';
  v_ruta := v_ana::text || '/foto-1765000000000.webp';
  v_otra := v_luis::text || '/foto-1765000000000.webp';
  perform set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);
  set local role authenticated;
  -- H-28.a nombre propio
  begin perform cambiar_mi_nombre('  Ana Torres Prueba  '); v_res := v_res || 'OK Ana cambia su nombre' || E'\n';
  exception when others then v_res := v_res || 'FALLO nombre: ' || sqlerrm || E'\n'; end;
  begin perform cambiar_mi_nombre('   '); v_res := v_res || 'FALLO aceptó nombre vacío' || E'\n';
  exception when others then v_res := v_res || 'OK nombre vacío rechazado: ' || sqlerrm || E'\n'; end;
  begin perform cambiar_mi_nombre(repeat('a', 81)); v_res := v_res || 'FALLO aceptó 81 caracteres' || E'\n';
  exception when others then v_res := v_res || 'OK 81 caracteres rechazado: ' || sqlerrm || E'\n'; end;
  -- H-28.e escribir perfiles directo: RLS lo impide
  begin update perfiles set nombre = 'Hackeado' where id = v_luis;
    get diagnostics v_n = row_count; v_res := v_res || case when v_n = '0' then 'OK' else 'FALLO' end || ' update directo a Luis cambió filas=' || v_n || E'\n';
  exception when others then v_res := v_res || 'OK update directo rechazado: ' || sqlerrm || E'\n'; end;
  -- H-28.b/e fotos: subir a su carpeta sí, a la de otro no
  begin insert into storage.objects (bucket_id, name, owner_id) values ('avatares', v_ruta, v_ana::text); v_res := v_res || 'OK Ana sube a su carpeta' || E'\n';
  exception when others then v_res := v_res || 'FALLO subir propia: ' || sqlerrm || E'\n'; end;
  begin insert into storage.objects (bucket_id, name, owner_id) values ('avatares', v_otra, v_ana::text); v_res := v_res || 'FALLO Ana subió a la carpeta de Luis' || E'\n';
  exception when others then v_res := v_res || 'OK carpeta ajena rechazada: ' || sqlerrm || E'\n'; end;
  begin insert into storage.objects (bucket_id, name, owner_id) values ('avatares', v_ana::text || '/script.html', v_ana::text); v_res := v_res || 'FALLO aceptó otro nombre de archivo' || E'\n';
  exception when others then v_res := v_res || 'OK nombre de archivo raro rechazado: ' || sqlerrm || E'\n'; end;
  begin perform poner_mi_foto(v_otra); v_res := v_res || 'FALLO puso la foto de otro' || E'\n';
  exception when others then v_res := v_res || 'OK poner foto ajena rechazada: ' || sqlerrm || E'\n'; end;
  begin perform poner_mi_foto(v_ana::text || '/foto-1765000000001.webp'); v_res := v_res || 'FALLO aceptó una foto que no existe' || E'\n';
  exception when others then v_res := v_res || 'OK foto inexistente rechazada: ' || sqlerrm || E'\n'; end;
  begin perform poner_mi_foto(v_ruta); v_res := v_res || 'OK Ana pone su foto' || E'\n';
  exception when others then v_res := v_res || 'FALLO poner foto: ' || sqlerrm || E'\n'; end;
  begin perform poner_mi_foto(null); v_res := v_res || 'OK Ana quita su foto' || E'\n';
  exception when others then v_res := v_res || 'FALLO quitar: ' || sqlerrm || E'\n'; end;
  -- Anónimo no ve fotos
  reset role;
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  set local role anon;
  select count(*)::text into v_n from storage.objects where bucket_id = 'avatares';
  v_res := v_res || case when v_n = '0' then 'OK' else 'FALLO' end || ' anónimo ve fotos=' || v_n || E'\n';
  begin perform cambiar_mi_nombre('x'); v_res := v_res || 'FALLO anónimo cambió nombre' || E'\n';
  exception when others then v_res := v_res || 'OK anónimo no cambia nombre: ' || sqlerrm || E'\n'; end;
  reset role;
  -- H-26 desactivado no cambia su nombre
  update perfiles set activo = false where id = v_luis;
  perform set_config('request.jwt.claims', json_build_object('sub', v_luis, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform cambiar_mi_nombre('Luis'); v_res := v_res || 'FALLO desactivado cambió su nombre' || E'\n';
  exception when others then v_res := v_res || 'OK desactivado no cambia su nombre: ' || sqlerrm || E'\n'; end;
  reset role;
  raise exception 'RESULTADOS:%', E'\n' || v_res;
end $$;

-- Correcciones de la revisión adversarial (migración 015). Cada línea dice OK o FALLO.
do $$
declare
  v_ana uuid; v_luis uuid; v_admin uuid; v_res text := ''; v_n int; v_a text; v_b text; i int;
begin
  select id into v_admin from perfiles where correo = 'master@usfq.edu.ec';
  select id into v_ana from perfiles where correo = 'ana.torres@estud.usfq.edu.ec';
  select id into v_luis from perfiles where correo = 'luis.vega@estud.usfq.edu.ec';
  v_a := v_ana::text || '/foto-1765000000000.webp';
  v_b := v_ana::text || '/foto-1765000000001.webp';
  perform set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into storage.objects (bucket_id, name, owner_id) values ('avatares', v_a, v_ana::text), ('avatares', v_b, v_ana::text);
  perform poner_mi_foto(v_b);
  begin perform cambiar_mi_nombre(E' '); v_res := v_res || 'FALLO aceptó espacio duro' || E'\n';
  exception when others then v_res := v_res || 'OK espacio duro rechazado: ' || sqlerrm || E'\n'; end;
  begin perform cambiar_mi_nombre(E'​'); v_res := v_res || 'FALLO aceptó ancho cero' || E'\n';
  exception when others then v_res := v_res || 'OK ancho cero rechazado: ' || sqlerrm || E'\n'; end;
  begin perform cambiar_mi_nombre(E'Ana‮Torres'); v_res := v_res || 'FALLO aceptó texto invertido' || E'\n';
  exception when others then v_res := v_res || 'OK texto invertido rechazado: ' || sqlerrm || E'\n'; end;
  begin perform cambiar_mi_nombre(E'Ana\nTorres'); v_res := v_res || 'FALLO aceptó salto de línea' || E'\n';
  exception when others then v_res := v_res || 'OK salto de línea rechazado: ' || sqlerrm || E'\n'; end;
  begin perform cambiar_mi_nombre('José Ñúñez'); v_res := v_res || 'OK acepta tildes y ñ' || E'\n';
  exception when others then v_res := v_res || 'FALLO tildes: ' || sqlerrm || E'\n'; end;
  select count(*) into v_n from storage.objects where bucket_id = 'avatares' and name like v_ana::text || '/%';
  v_res := v_res || case when v_n = 2 then 'OK' else 'FALLO' end || ' Ana ve sus 2 archivos=' || v_n || E'\n';
  perform set_config('request.jwt.claims', json_build_object('sub', v_luis, 'role', 'authenticated')::text, true);
  select count(*) into v_n from storage.objects where bucket_id = 'avatares' and name = v_a;
  v_res := v_res || case when v_n = 0 then 'OK' else 'FALLO' end || ' Luis no ve la foto vieja=' || v_n || E'\n';
  select count(*) into v_n from storage.objects where bucket_id = 'avatares' and name = v_b;
  v_res := v_res || case when v_n = 1 then 'OK' else 'FALLO' end || ' Luis ve la foto puesta=' || v_n || E'\n';
  begin perform quitar_foto_de(v_ana); v_res := v_res || 'FALLO staff quitó foto ajena' || E'\n';
  exception when others then v_res := v_res || 'OK staff no quita foto ajena: ' || sqlerrm || E'\n'; end;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  begin perform quitar_foto_de(v_ana); v_res := v_res || 'OK admin quita la foto de Ana' || E'\n';
  exception when others then v_res := v_res || 'FALLO admin quitar: ' || sqlerrm || E'\n'; end;
  perform set_config('request.jwt.claims', json_build_object('sub', v_luis, 'role', 'authenticated')::text, true);
  select count(*) into v_n from storage.objects where bucket_id = 'avatares' and name = v_b;
  v_res := v_res || case when v_n = 0 then 'OK' else 'FALLO' end || ' quitada, Luis ya no la ve=' || v_n || E'\n';
  perform set_config('request.jwt.claims', json_build_object('sub', v_ana, 'role', 'authenticated')::text, true);
  for i in 2..19 loop insert into storage.objects (bucket_id, name, owner_id) values ('avatares', v_ana::text || '/foto-17650000000' || lpad(i::text, 2, '0') || '.webp', v_ana::text); end loop;
  begin insert into storage.objects (bucket_id, name, owner_id) values ('avatares', v_ana::text || '/foto-1765000000099.webp', v_ana::text); v_res := v_res || 'FALLO subió el archivo 21' || E'\n';
  exception when others then v_res := v_res || 'OK archivo 21 rechazado: ' || sqlerrm || E'\n'; end;
  reset role;
  update perfiles set activo = false where id = v_luis;
  update perfiles set foto = v_a where id = v_ana;
  perform set_config('request.jwt.claims', json_build_object('sub', v_luis, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into v_n from storage.objects where bucket_id = 'avatares';
  v_res := v_res || case when v_n = 0 then 'OK' else 'FALLO' end || ' desactivado ve fotos=' || v_n || E'\n';
  reset role;
  raise exception 'RESULTADOS:%', E'\n' || v_res;
end $$;
