-- Spec 06. Aplicada el 10-dic-2026. Dos funciones con el mismo nombre y parámetros por defecto hacían ambigua
-- la llamada del sitio publicado (7 parámetros). La nueva se renombra y la vieja recupera su permiso.
alter function guardar_tarea(uuid, text, text, timestamptz, boolean, jsonb, uuid[], text) rename to guardar_tarea_v2;
grant execute on function guardar_tarea(uuid, text, text, timestamptz, boolean, jsonb, uuid[]) to authenticated;
