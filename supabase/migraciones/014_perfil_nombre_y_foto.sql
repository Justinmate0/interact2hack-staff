-- Spec 08 (H-28). Cada usuario cambia su nombre y su foto (R2, N-21, S-18).
-- La tabla perfiles sigue con RLS de solo lectura: se escribe solo con estas funciones.
alter table perfiles add column foto text
  check (foto is null or foto ~ '^[0-9a-f-]{36}/foto-[0-9]{10,16}\.(webp|png|jpeg)$');

-- R2, N-21: el nombre propio, de 1 a 80 caracteres. Solo cambia la fila de quien llama.
create function cambiar_mi_nombre(p_nombre text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v text := btrim(coalesce(p_nombre, ''), E' \t\r\n');
begin
  if auth.uid() is null then raise exception 'Inicia sesión de nuevo.' using errcode = '42501'; end if;
  if v = '' then raise exception 'Escribe tu nombre.' using errcode = 'P0001'; end if;
  if char_length(v) > 80 then raise exception 'El nombre tiene como máximo 80 caracteres.' using errcode = 'P0001'; end if;
  update perfiles set nombre = v where id = auth.uid() and activo;
  if not found then raise exception 'Tu cuenta ya no está activa.' using errcode = '42501'; end if;
end $$;

-- R2, N-21: guarda la ruta de la foto ya subida (o null para quitarla). La ruta tiene que estar en su carpeta.
create function poner_mi_foto(p_ruta text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión de nuevo.' using errcode = '42501'; end if;
  if p_ruta is not null then
    if p_ruta !~ ('^' || auth.uid()::text || '/foto-[0-9]{10,16}\.(webp|png|jpeg)$') then
      raise exception 'Esa foto no es tuya.' using errcode = '42501';
    end if;
    if not exists (select 1 from storage.objects where bucket_id = 'avatares' and name = p_ruta) then
      raise exception 'La foto no se subió. Intenta de nuevo.' using errcode = 'P0001';
    end if;
  end if;
  update perfiles set foto = p_ruta where id = auth.uid() and activo;
  if not found then raise exception 'Tu cuenta ya no está activa.' using errcode = '42501'; end if;
end $$;

revoke all on function cambiar_mi_nombre(text) from public, anon;
revoke all on function poner_mi_foto(text) from public, anon;
grant execute on function cambiar_mi_nombre(text) to authenticated;
grant execute on function poner_mi_foto(text) to authenticated;

-- Bucket privado: máximo 1 MB por archivo y solo imágenes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', false, 1048576, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do nothing;

-- Las fotos las ven solo usuarios con sesión (S-18). Cada uno sube solo a su carpeta, con nombre nuevo.
-- No hay política para cambiar ni borrar archivos: quitar la foto pone perfiles.foto en null.
create policy avatares_ver on storage.objects for select to authenticated
  using (bucket_id = 'avatares');
create policy avatares_subir on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatares'
    and name ~ ('^' || auth.uid()::text || '/foto-[0-9]{10,16}\.(webp|png|jpeg)$')
    and exists (select 1 from public.perfiles where id = auth.uid() and activo)
  );
