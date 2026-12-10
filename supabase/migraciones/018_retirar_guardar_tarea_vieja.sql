-- Deuda D-20: la app publicada (main, desde la spec 06) solo usa guardar_tarea_v2.
-- La versión de 7 parámetros ignora las indicaciones; se le quita el permiso para que nadie la llame.
-- No se borra (AGENTS: sin drop en migraciones); si hiciera falta, se vuelve a dar el permiso.
revoke execute on function guardar_tarea(uuid, text, text, timestamptz, boolean, jsonb, uuid[]) from public, anon, authenticated;
