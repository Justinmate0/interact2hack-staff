import { createClient } from '@supabase/supabase-js'

// Solo la URL y la clave pública (publishable). La clave secreta nunca va en el frontend.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const configurado = !!url && !!clave

export const supabase = createClient(url ?? 'http://localhost', clave ?? 'sin-clave', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  realtime: { params: { eventsPerSecond: 10 } },
})

// Spec 17 (H-59): sin red, una sesión vencida no se puede renovar y supabase-js responde «sin sesión».
// La cuenta que dejó la sesión guardada en este celular sirve para mostrar su copia y su cola mientras vuelve la red.
export function usuarioGuardado(): string | null {
  try {
    const claveAuth = (supabase.auth as unknown as { storageKey?: string }).storageKey
    if (!claveAuth) return null
    const v = JSON.parse(localStorage.getItem(claveAuth) ?? 'null') as { user?: { id?: unknown } } | null
    return typeof v?.user?.id === 'string' ? v.user.id : null
  } catch { return null }
}
