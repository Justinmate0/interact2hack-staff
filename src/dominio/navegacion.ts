// Spec 10 (H-33.b): cuándo se esconde la barra inferior, como en Instagram.
// Baja más de UMBRAL px → se esconde. Sube cualquier cantidad → vuelve. Cerca del inicio siempre se ve.

export const UMBRAL_PX = 8
export const ZONA_INICIO_PX = 64

export interface EstadoBarra {
  oculta: boolean
  ancla: number // altura desde la que se mide la bajada
}

export function debeOcultar(e: EstadoBarra, y: number, bloqueada = false): EstadoBarra {
  if (bloqueada || y <= ZONA_INICIO_PX) return { oculta: false, ancla: y }
  if (y < e.ancla) return { oculta: false, ancla: y } // subió: vuelve y se mide desde aquí
  if (y - e.ancla > UMBRAL_PX) return { oculta: true, ancla: y }
  return e
}
