-- Spec 08, correcciones de la revisión adversarial.
-- 1. Cada uno ve solo las fotos que hoy están puestas en un perfil que puede ver, más las de su propia carpeta.
--    Las fotos quitadas o cambiadas ya no las ve nadie más. Un desactivado con sesión abierta no ve ninguna.
-- 2. Máximo 20 archivos por persona: nadie llena el plan gratis subiendo sin fin.
-- 3. El bucket se deja privado y con límites aunque ya existiera.
-- 4. Nombres sin caracteres invisibles, de control ni de dirección de texto, y con al menos una letra o número.
-- 5. Un administrador puede quitar la foto de cualquiera (por ejemplo, una inapropiada).

update storage.buckets set public = false, file_size_limit = 1048576, allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg']
 where id = 'avatares';

create function fotos_subidas() returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from storage.objects where bucket_id = 'avatares' and name like auth.uid()::text || '/%'
$$;
revoke all on function fotos_subidas() from public, anon;
grant execute on function fotos_subidas() to authenticated;

alter policy avatares_ver on storage.objects
  using (
    bucket_id = 'avatares' and (es_admin() or es_staff())
    and (name like auth.uid()::text || '/%' or exists (select 1 from public.perfiles p where p.foto = name))
  );
alter policy avatares_subir on storage.objects
  with check (
    bucket_id = 'avatares'
    and name ~ ('^' || auth.uid()::text || '/foto-[0-9]{10,16}\.(webp|png|jpeg)$')
    and exists (select 1 from public.perfiles where id = auth.uid() and activo)
    and fotos_subidas() < 20
  );

create or replace function cambiar_mi_nombre(p_nombre text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v text := btrim(coalesce(p_nombre, ''), E' \t\r\n ');
begin
  if auth.uid() is null then raise exception 'Inicia sesión de nuevo.' using errcode = '42501'; end if;
  if v !~ '[[:alnum:]]' then raise exception 'Escribe tu nombre.' using errcode = 'P0001'; end if;
  if v ~ E'[\\x01-\\x1f\\x7f\\u200b-\\u200f\\u202a-\\u202e\\u2060-\\u2069\\ufeff]' then
    raise exception 'El nombre tiene caracteres que no se pueden usar.' using errcode = 'P0001';
  end if;
  if char_length(v) > 80 then raise exception 'El nombre tiene como máximo 80 caracteres.' using errcode = 'P0001'; end if;
  update perfiles set nombre = v where id = auth.uid() and activo;
  if not found then raise exception 'Tu cuenta ya no está activa.' using errcode = '42501'; end if;
end $$;

create function quitar_foto_de(p_usuario uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo un administrador puede quitar la foto de otra persona.' using errcode = '42501'; end if;
  update perfiles set foto = null where id = p_usuario;
end $$;
revoke all on function quitar_foto_de(uuid) from public, anon;
grant execute on function quitar_foto_de(uuid) to authenticated;
