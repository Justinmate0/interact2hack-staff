// R2, N-21: recorta la foto al centro y la reduce a 256 × 256 en WebP antes de subirla (unos 20 KB).
// Solo usa el navegador (canvas); no hay reglas de negocio aquí.
export const LADO_FOTO = 256

export async function prepararFoto(archivo: File): Promise<Blob> {
  const imagen = await createImageBitmap(archivo)
  const lado = Math.min(imagen.width, imagen.height)
  const lienzo = document.createElement('canvas')
  lienzo.width = LADO_FOTO
  lienzo.height = LADO_FOTO
  const ctx = lienzo.getContext('2d')
  if (!ctx) throw new Error('Este navegador no puede preparar la foto.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(imagen, (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado, 0, 0, LADO_FOTO, LADO_FOTO)
  imagen.close()
  return new Promise((listo, falla) =>
    lienzo.toBlob((b) => (b ? listo(b) : falla(new Error('No se pudo preparar la foto.'))), 'image/webp', 0.85))
}
