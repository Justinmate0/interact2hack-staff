// Función de servidor (Supabase Edge Function). Crea y cambia usuarios con la clave secreta,
// que vive solo aquí (variable SUPABASE_SERVICE_ROLE_KEY) y nunca llega al navegador (AGENTS.md).
// Antes de cada acción comprueba que quien llama es un administrador activo.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (cuerpo: unknown, estado = 200) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...cors, 'Content-Type': 'application/json' } })
const falla = (error: string, estado = 400) => json({ error }, estado)

const correoValido = (c: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return falla('Método no permitido.', 405)

  const url = Deno.env.get('SUPABASE_URL')!
  const secreta = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
  const servidor = createClient(url, secreta, { auth: { persistSession: false } })

  // Quién llama: se lee del token y se confirma en la tabla de perfiles.
  const { data: quien } = await servidor.auth.getUser(token)
  if (!quien.user) return falla('Inicia sesión de nuevo.', 401)
  const { data: yo } = await servidor.from('perfiles').select('perfil, activo').eq('id', quien.user.id).maybeSingle()
  if (!yo || yo.perfil !== 'admin' || !yo.activo) return falla('Solo un administrador puede hacer esto.', 403)

  interface Cuerpo {
    accion?: string; id?: string; nombre?: string; correo?: string; telefono?: string; perfil?: string
    contrasena?: string; entrega?: string; disponibilidad?: unknown; activo?: unknown
  }
  let c: Cuerpo
  try { c = await req.json() } catch { return falla('Datos inválidos.') }
  const id = String(c.id ?? '')

  if (c.accion === 'crear') {
    const correo = String(c.correo ?? '').trim().toLowerCase()
    const nombre = String(c.nombre ?? '').trim()
    const telefono = String(c.telefono ?? '').replace(/\s/g, '')
    if (!nombre) return falla('Escribe el nombre completo.')
    if ([...nombre].length > 80) return falla('El nombre tiene como máximo 80 caracteres.') // igual que cambiar_mi_nombre
    if (!correoValido(correo)) return falla('Escribe un correo válido.')
    if (!/^\d{10}$/.test(telefono)) return falla('Escribe un celular de 10 dígitos.')
    if (c.perfil !== 'admin' && c.perfil !== 'staff') return falla('Perfil inválido.')
    if (String(c.contrasena ?? '').length < 8) return falla('Usa al menos 8 caracteres en la contraseña.')
    const { data: creado, error } = await servidor.auth.admin.createUser({ email: correo, password: c.contrasena, email_confirm: true })
    if (error || !creado.user) return falla(/already|registered/i.test(error?.message ?? '') ? 'Ya existe un usuario con ese correo.' : 'No se pudo crear la cuenta.')
    const { error: e2 } = await servidor.from('perfiles').insert({
      id: creado.user.id, nombre, correo, telefono, perfil: c.perfil, master: false, activo: true,
      disponibilidad: c.perfil === 'staff' ? (c.disponibilidad ?? null) : null,
      entrega: c.entrega === 'persona' ? 'persona' : 'correo',
    })
    if (e2) {
      await servidor.auth.admin.deleteUser(creado.user.id) // sin perfil no sirve la cuenta
      return falla('No se pudo guardar el perfil.')
    }
    return json({ id: creado.user.id })
  }

  if (c.accion === 'editar') {
    const correo = String(c.correo ?? '').trim().toLowerCase()
    const telefono = String(c.telefono ?? '').replace(/\s/g, '')
    if (!String(c.nombre ?? '').trim()) return falla('Escribe el nombre completo.')
    if ([...String(c.nombre).trim()].length > 80) return falla('El nombre tiene como máximo 80 caracteres.')
    if (!correoValido(correo)) return falla('Escribe un correo válido.')
    if (!/^\d{10}$/.test(telefono)) return falla('Escribe un celular de 10 dígitos.')
    const { data: u } = await servidor.from('perfiles').select('perfil, correo').eq('id', id).maybeSingle()
    if (!u) return falla('Ese usuario no existe.', 404)
    if (correo !== u.correo) {
      const { error } = await servidor.auth.admin.updateUserById(id, { email: correo, email_confirm: true })
      if (error) return falla('No se pudo cambiar el correo (¿ya lo usa otra persona?).')
    }
    const { error } = await servidor.from('perfiles').update({
      nombre: String(c.nombre).trim(), correo, telefono,
      ...(u.perfil === 'staff' ? { disponibilidad: c.disponibilidad ?? null } : {}),
    }).eq('id', id)
    if (error) return falla('No se pudo guardar.')
    return json({ ok: true })
  }

  if (c.accion === 'contrasena') {
    if (String(c.contrasena ?? '').length < 8) return falla('Usa al menos 8 caracteres.')
    const { error } = await servidor.auth.admin.updateUserById(id, { password: c.contrasena })
    return error ? falla('No se pudo cambiar la contraseña.') : json({ ok: true })
  }

  if (c.accion === 'activo') {
    // R3, S-17: nadie desactiva al master ni a sí mismo.
    const { data: u } = await servidor.from('perfiles').select('master').eq('id', id).maybeSingle()
    if (!u) return falla('Ese usuario no existe.', 404)
    if (u.master) return falla('El administrador master no se puede desactivar.')
    if (id === quien.user.id) return falla('No puedes desactivarte a ti mismo.')
    const activo = c.activo === true || c.activo === 'true'
    const { error } = await servidor.from('perfiles').update({ activo }).eq('id', id)
    if (error) return falla('No se pudo guardar.')
    if (!activo) {
      // S-24: pierde su lugar en las tareas pendientes; las completadas se conservan tal cual.
      const { data: pendientes, error: e1 } = await servidor.from('tareas').select('id').is('completada_por', null)
      if (e1) return falla('Se desactivó la cuenta, pero no se pudo sacar de sus tareas. Intenta de nuevo.', 500)
      const ids = (pendientes ?? []).map((t) => t.id)
      if (ids.length > 0) {
        const { error: e2 } = await servidor.from('tarea_responsables').update({ quitado: true }).eq('usuario_id', id).in('tarea_id', ids)
        const { error: e3 } = await servidor.from('tareas').update({ ejecuta_por: null }).eq('ejecuta_por', id).is('completada_por', null)
        if (e2 || e3) return falla('Se desactivó la cuenta, pero no se pudo sacar de sus tareas. Intenta de nuevo.', 500)
      }
      const { error: e4 } = await servidor.auth.admin.updateUserById(id, { ban_duration: '876000h' }) // no puede volver a entrar
      if (e4) return falla('Se desactivó la cuenta, pero no se pudo bloquear su acceso. Intenta de nuevo.', 500)
    } else {
      const { error: e5 } = await servidor.auth.admin.updateUserById(id, { ban_duration: 'none' })
      if (e5) return falla('No se pudo reactivar el acceso.', 500)
    }
    return json({ ok: true })
  }

  return falla('Acción desconocida.')
})
