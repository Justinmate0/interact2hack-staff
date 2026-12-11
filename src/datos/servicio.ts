// Única capa que habla con Supabase. Devuelve datos del dominio y errores en español.
import type { Paso, Tarea } from '../dominio/tareas'
import type { Perfil, Rango, Usuario } from '../dominio/usuarios'
import type { Punto } from '../dominio/mapa'
import { supabase } from './cliente'
import type { Reporte } from '../dominio/reportes'
import { aReportes, aTareas, aUsuario, type FilaReporte, type FilasTodas } from './mapeo'

export interface Datos {
  tareas: Tarea[]
  usuarios: Usuario[]
  lugares: string[]
  ubicaciones: Record<string, Punto> // spec 09: lugares ubicados en el mapa, por nombre
  referencias: Record<string, string> // spec 15: cómo llegar a cada lugar, por nombre
  reportes: Reporte[] // spec 18 (R32): avisos de problema; el administrador ve todos y el staff los suyos
}

export class ErrorServicio extends Error {
  // Spec 17: true cuando lo dijo una regla de nuestras funciones (P0001, 42501 con motivo propio). Ese cambio no se reintenta.
  constructor(mensaje: string, readonly deRegla = false) { super(mensaje) }
}
// Spec 17: falló la red, la sesión o el servidor, no una regla. El cambio se puede volver a intentar.
export class ErrorDeRed extends ErrorServicio {}

// Códigos pasajeros: PostgREST sin base (PGRST000-003), tiempo agotado, conflictos, sin recursos, conexión.
const PASAJERO = /^(PGRST00[0-3]|57014|40001|40P01|53\d{3}|08\w{3})$/

// Traduce lo que devuelve Supabase a un mensaje que el usuario entienda.
export function fallo(e: { message?: string; code?: string } | null | undefined, porDefecto = 'No se pudo completar la acción. Intenta de nuevo.'): ErrorServicio {
  const m = e?.message ?? ''
  // P0001 y 42501 salen de nuestras funciones, que ya escriben el motivo en español.
  if ((e?.code === 'P0001' || e?.code === '42501') && /[áéíóúñ¿¡]|^[A-ZÁÉÍÓÚ][a-záéíóúñ ]+\./.test(m) && !/row-level security/i.test(m)) return new ErrorServicio(m, true)
  if (PASAJERO.test(e?.code ?? '')) return new ErrorDeRed('El servidor no responde ahora. Se vuelve a intentar.')
  // Sin sesión las llamadas van como anónimo y la función no se deja ejecutar: es la sesión, no la regla.
  if (/permission denied for function/i.test(m)) return new ErrorDeRed('Tu sesión venció. Inicia sesión de nuevo.')
  if (/banned/i.test(m)) return new ErrorServicio('Tu cuenta ya no está activa. Habla con un administrador.')
  if (/row-level security|permission denied/i.test(m)) return new ErrorServicio('No tienes permiso para hacer eso.')
  if (/duplicate key/i.test(m)) return new ErrorServicio('Eso ya existe.')
  if (/session missing|JWT expired/i.test(m)) return new ErrorDeRed('Tu sesión venció. Inicia sesión de nuevo.')
  if (/Password should be at least/i.test(m)) return new ErrorServicio('Usa al menos 8 caracteres.')
  if (/Failed to fetch|NetworkError|Load failed|fetch failed/i.test(m)) return new ErrorDeRed('Sin conexión con el servidor. Revisa tu internet.')
  if (/Invalid login credentials/i.test(m)) return new ErrorServicio('Correo o contraseña incorrectos.')
  if (/Email rate limit|over_email_send_rate_limit|rate limit/i.test(m)) return new ErrorServicio('Demasiados intentos. Espera unos minutos.')
  if (/New password should be different/i.test(m)) return new ErrorServicio('La contraseña nueva debe ser distinta de la actual.')
  // Sin código no vino de la base de datos (servidor caído, respuesta cortada): se puede reintentar.
  return e?.code ? new ErrorServicio(porDefecto) : new ErrorDeRed(porDefecto)
}
const ok = (e: { message?: string; code?: string } | null | undefined) => { if (e) throw fallo(e) }

// ---- Lectura ---------------------------------------------------------------------------------

export async function cargarTodo(ahora = Date.now()): Promise<Datos> {
  const [p, l, t, s, r, rp] = await Promise.all([
    supabase.from('perfiles').select('id,nombre,correo,telefono,perfil,master,activo,disponibilidad,entrega,foto'),
    supabase.from('lugares').select('id,nombre,lat,lng,referencia').order('nombre'),
    supabase.from('tareas').select('id,titulo,lugar_id,vence,urgente,prioridad,ejecuta_por,completada_por,indicaciones,reabierta_veces,completada_antes_por,observaciones,eliminada,en_edicion_por,en_edicion_desde'),
    supabase.from('pasos').select('id,tarea_id,orden,texto,hecho,quitado'),
    supabase.from('tarea_responsables').select('tarea_id,usuario_id,quitado'),
    supabase.from('reportes').select('id,tarea_id,autor_id,texto,creado_en,visto_por,visto_en'),
  ])
  for (const x of [p, l, t, s, r, rp]) ok(x.error)
  const filas: FilasTodas = {
    perfiles: (p.data ?? []) as FilasTodas['perfiles'], lugares: l.data ?? [], tareas: (t.data ?? []) as FilasTodas['tareas'],
    pasos: s.data ?? [], responsables: r.data ?? [],
  }
  const fotos = await urlsDeFotos(filas.perfiles.flatMap((x) => (x.foto ? [x.foto] : [])))
  const usuarios = filas.perfiles.map((x) => ({ ...aUsuario(x), foto: x.foto ? fotos.get(x.foto) ?? null : null }))
  const ubicaciones: Record<string, Punto> = {}
  for (const x of filas.lugares) if (x.lat != null && x.lng != null) ubicaciones[x.nombre] = { lat: x.lat, lng: x.lng }
  const referencias: Record<string, string> = {}
  for (const x of filas.lugares) if (x.referencia) referencias[x.nombre] = x.referencia
  return { tareas: aTareas(filas, ahora), usuarios, lugares: filas.lugares.map((x) => x.nombre), ubicaciones, referencias, reportes: aReportes((rp.data ?? []) as FilaReporte[]) }
}

// R2, N-21: las fotos están en un bucket privado. Se leen con URLs firmadas de 1 hora, que se reutilizan
// mientras les queden más de 10 minutos, para no volver a descargar la imagen en cada recarga.
const BUCKET_FOTOS = 'avatares'
const firmadas = new Map<string, { url: string; vence: number }>()
async function urlsDeFotos(rutas: string[]): Promise<Map<string, string>> {
  const ahora = Date.now()
  const faltan = rutas.filter((r) => (firmadas.get(r)?.vence ?? 0) < ahora + 10 * 60000)
  if (faltan.length > 0) {
    const { data, error } = await supabase.storage.from(BUCKET_FOTOS).createSignedUrls(faltan, 3600)
    if (!error) for (const d of data ?? []) if (d.signedUrl && d.path) firmadas.set(d.path, { url: d.signedUrl, vence: ahora + 3600000 })
    // Si falla, se muestran las iniciales: una foto no debe impedir que cargue la app.
  }
  const res = new Map<string, string>()
  for (const r of rutas) { const f = firmadas.get(r); if (f) res.set(r, f.url) }
  return res
}

// H-17: avisa cuando cambia cualquier tabla. Junta los avisos seguidos en uno solo.
// Además recarga cada 45 s y cada vez que el canal se cae o se reconecta: si una tarea deja de ser visible
// para alguien (la eliminan o lo quitan de ella), la base no manda ningún aviso, y así se entera igual.
export function escucharCambios(alCambiar: () => void): () => void {
  let id: ReturnType<typeof setTimeout> | undefined
  const aviso = () => { clearTimeout(id); id = setTimeout(alCambiar, 300) }
  let canal = supabase.channel('cambios')
  for (const tabla of ['perfiles', 'lugares', 'tareas', 'pasos', 'tarea_responsables', 'reportes']) {
    canal = canal.on('postgres_changes', { event: '*', schema: 'public', table: tabla }, aviso)
  }
  canal.subscribe((estado) => { if (estado === 'SUBSCRIBED' || estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT' || estado === 'CLOSED') aviso() })
  const respaldo = setInterval(alCambiar, 45000)
  return () => { clearTimeout(id); clearInterval(respaldo); void supabase.removeChannel(canal) }
}

// ---- Acceso ----------------------------------------------------------------------------------

export async function entrar(correo: string, clave: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: correo.trim().toLowerCase(), password: clave })
  ok(error)
}
// Sin red el cierre global falla y no borra nada: entonces se cierra al menos en este celular.
export async function salir() {
  const { error } = await supabase.auth.signOut()
  if (error) await supabase.auth.signOut({ scope: 'local' })
}

// Spec 17: sin sesión no se envía la cola (iría como anónimo y se rechazaría todo).
export async function haySesion(): Promise<boolean> {
  try { return !!(await supabase.auth.getSession()).data.session } catch { return false }
}

export async function pedirRecuperacion(correo: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(correo.trim().toLowerCase(), { redirectTo: window.location.origin })
  ok(error)
}
export async function ponerContrasena(nueva: string) {
  const { error } = await supabase.auth.updateUser({ password: nueva })
  ok(error)
}
export async function cambiarMiContrasena(correo: string, actual: string, nueva: string) {
  const { error: e1 } = await supabase.auth.signInWithPassword({ email: correo, password: actual })
  if (e1) throw new ErrorServicio('La contraseña actual no es correcta.')
  await ponerContrasena(nueva)
}

// ---- Tareas (administrador) ------------------------------------------------------------------

// `lugar` puede ser un lugar nuevo (opción «Otro»): la base de datos lo agrega a la lista (S-26).
// H-54.d: guardar_tarea_v3 = guardar_tarea_v2 más la prioridad, en una sola transacción.
export async function guardarTarea(t: Pick<Tarea, 'id' | 'titulo' | 'lugar' | 'vence' | 'urgente' | 'pasos' | 'responsables' | 'indicaciones' | 'prioridad'>) {
  const { error } = await supabase.rpc('guardar_tarea_v3', {
    p_prioridad: t.prioridad ?? 'normal',
    p_id: t.id, p_titulo: t.titulo, p_lugar: t.lugar, p_vence: t.vence, p_urgente: t.urgente,
    p_pasos: t.pasos.map((p: Paso) => ({ texto: p.texto, hecho: p.hecho })), p_responsables: t.responsables,
    p_indicaciones: t.indicaciones,
  })
  ok(error)
}
export async function eliminarTarea(id: string) { ok((await supabase.rpc('eliminar_tarea', { p_tarea: id })).error) }
export async function tomarEdicion(id: string) { ok((await supabase.rpc('tomar_edicion', { p_tarea: id })).error) }
export async function soltarEdicion(id: string) { await supabase.rpc('soltar_edicion', { p_tarea: id }) }
export async function soltarMisEdiciones() { await supabase.rpc('soltar_mis_ediciones') }
export async function agregarLugar(nombre: string) {
  const { error } = await supabase.from('lugares').insert({ nombre })
  if (error?.code === '23505') throw new ErrorServicio('Ese lugar ya está en la lista.')
  ok(error)
}
// R30, S-28: reabrir una completada con fecha nueva y aclaración opcional.
// H-30: solo administradores (lo comprueba la base de datos). Con null se quita del mapa.
export async function ubicarLugar(nombre: string, p: Punto | null) {
  ok((await supabase.rpc('ubicar_lugar', { p_lugar: nombre, p_lat: p?.lat ?? null, p_lng: p?.lng ?? null })).error)
}
// H-52.b: solo administradores (lo comprueba la base de datos). Vacía la quita.
export async function describirLugar(nombre: string, referencia: string) {
  ok((await supabase.rpc('describir_lugar', { p_lugar: nombre, p_referencia: referencia })).error)
}
export async function reabrirTarea(id: string, vence: string, aclaracion: string) {
  ok((await supabase.rpc('reabrir_tarea', { p_tarea: id, p_vence: vence, p_aclaracion: aclaracion })).error)
}
// Spec 18 (R32, H-60, H-61): avisar de un problema y marcarlo como visto.
export async function reportarProblema(tareaId: string, texto: string) { ok((await supabase.rpc('reportar_problema', { p_tarea: tareaId, p_texto: texto })).error) }
export async function marcarReporteVisto(id: string) { ok((await supabase.rpc('marcar_reporte_visto', { p_reporte: id })).error) }
export async function reiniciarDemo() { ok((await supabase.rpc('reiniciar_demo')).error) }

// ---- Tareas (staff) --------------------------------------------------------------------------

export async function marcarPaso(pasoId: string, hecho: boolean) { ok((await supabase.rpc('marcar_paso', { p_paso: pasoId, p_hecho: hecho })).error) }
export async function guardarObservaciones(id: string, texto: string) { ok((await supabase.rpc('guardar_observaciones', { p_tarea: id, p_texto: texto })).error) }
export async function finalizarTarea(id: string, observaciones: string) { ok((await supabase.rpc('finalizar_tarea', { p_tarea: id, p_observaciones: observaciones })).error) }

// ---- Usuarios (función de servidor: la clave secreta nunca sale de allí) ----------------------

export interface NuevoUsuario {
  nombre: string; correo: string; telefono: string; perfil: Perfil; contrasena: string
  entrega: 'correo' | 'persona'; disponibilidad?: (Rango | null)[]
}
async function admin(cuerpo: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('admin-usuarios', { body: cuerpo })
  if (error) {
    let m = ''
    try { m = (await (error as { context?: Response }).context?.json())?.error ?? '' } catch { /* sin cuerpo */ }
    throw new ErrorServicio(m || 'No se pudo completar la acción. Intenta de nuevo.')
  }
  return data
}
export const crearUsuario = (u: NuevoUsuario) => admin({ accion: 'crear', ...u })
export const editarUsuario = (u: Pick<Usuario, 'id' | 'nombre' | 'correo' | 'telefono' | 'disponibilidad'>) => admin({ accion: 'editar', ...u })
export const cambiarContrasenaAjena = (id: string, contrasena: string) => admin({ accion: 'contrasena', id, contrasena })
export const ponerActivo = (id: string, activo: boolean) => admin({ accion: 'activo', id, activo })

// ---- Perfil propio (R2, N-21) ------------------------------------------------------------------

export async function cambiarMiNombre(nombre: string) { ok((await supabase.rpc('cambiar_mi_nombre', { p_nombre: nombre })).error) }

// Cada subida usa un nombre nuevo, así el navegador no muestra la foto anterior guardada en caché.
export async function subirMiFoto(uid: string, imagen: Blob) {
  // Safari puede devolver PNG en lugar de WebP: se sube con el tipo real.
  const tipo = imagen.type === 'image/webp' || imagen.type === 'image/jpeg' ? imagen.type : 'image/png'
  const ruta = `${uid}/foto-${Date.now()}.${tipo.split('/')[1]}`
  const { error } = await supabase.storage.from(BUCKET_FOTOS).upload(ruta, imagen, { contentType: tipo, upsert: false })
  if (error) throw fallo(error, 'No se pudo subir la foto. Intenta de nuevo.')
  ok((await supabase.rpc('poner_mi_foto', { p_ruta: ruta })).error)
}
export async function quitarFotoDe(id: string) { ok((await supabase.rpc('quitar_foto_de', { p_usuario: id })).error) }
export async function quitarMiFoto() { ok((await supabase.rpc('poner_mi_foto', { p_ruta: null })).error) }
