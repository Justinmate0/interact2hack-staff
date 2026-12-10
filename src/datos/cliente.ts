import { createClient } from '@supabase/supabase-js'

// Solo la URL y la clave pública (publishable). La clave secreta nunca va en el frontend.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const configurado = !!url && !!clave

export const supabase = createClient(url ?? 'http://localhost', clave ?? 'sin-clave', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  realtime: { params: { eventsPerSecond: 10 } },
})
