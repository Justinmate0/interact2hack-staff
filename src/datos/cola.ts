// Spec 17 (H-58): la cola de cambios sin conexión vive en este celular, por usuario.
import { agregarACola, vigentes, type Cambio, type CambioNuevo } from '../dominio/cola'
import { ErrorDeRed, ErrorServicio, guardarObservaciones, haySesion, marcarPaso, type Datos } from './servicio'

const claveCola = (usuario: string) => `i2h-cola-${usuario}`
const claveDatos = (usuario: string) => `i2h-datos-${usuario}`
const INTENTOS = 3 // rechazos que no son de regla ni de red: a la tercera se descarta

let enVuelo: string | null = null // id del cambio que se está enviando ahora

function esCambio(x: unknown): x is Cambio {
  if (!x || typeof x !== 'object') return false
  const c = x as Record<string, unknown>
  if (typeof c.id !== 'string' || typeof c.tareaId !== 'string' || typeof c.cuando !== 'number') return false
  return (c.tipo === 'paso' && typeof c.pasoId === 'string' && typeof c.hecho === 'boolean')
    || (c.tipo === 'observaciones' && typeof c.texto === 'string')
}

export function leerCola(usuario: string): Cambio[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(claveCola(usuario)) ?? '[]')
    return Array.isArray(v) ? v.filter(esCambio) : []
  } catch { return [] }
}

function guardarCola(usuario: string, cola: Cambio[]) {
  try {
    if (cola.length) localStorage.setItem(claveCola(usuario), JSON.stringify(cola))
    else localStorage.removeItem(claveCola(usuario))
  } catch { /* sin almacenamiento: no se puede guardar para después */ }
}

const nuevoId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`)

export function encolar(usuario: string, nuevo: CambioNuevo): Cambio[] {
  const cola = agregarACola(leerCola(usuario), { ...nuevo, id: nuevoId(), cuando: Date.now() }, enVuelo)
  guardarCola(usuario, cola)
  return cola
}

export interface ResultadoEnvio { enviados: number; rechazados: string[]; quedan: number }

// H-58.b y H-58.d: se envía en orden.
// - Falla de red, sesión o servidor: para y lo deja para después.
// - Regla del servidor (P0001 o 42501 con motivo): se descarta y se devuelve el motivo.
// - Otro rechazo: se reintenta hasta INTENTOS veces y después se descarta.
// Un cambio de hace más de un día ya no se manda.
async function enviarSinBloqueo(usuario: string): Promise<ResultadoEnvio> {
  const r: ResultadoEnvio = { enviados: 0, rechazados: [], quedan: 0 }
  const todos = leerCola(usuario)
  let cola = vigentes(todos, Date.now())
  if (cola.length < todos.length) { r.rechazados.push('pasó más de un día sin conexión y ya no se envió.'); guardarCola(usuario, cola) }
  if (cola.length && !(await haySesion())) { r.quedan = cola.length; return r }
  while (cola.length) {
    const c = cola[0]
    let quitar = true
    enVuelo = c.id
    try {
      if (c.tipo === 'paso') await marcarPaso(c.pasoId, c.hecho)
      else await guardarObservaciones(c.tareaId, c.texto)
      r.enviados++
    } catch (e) {
      if (e instanceof ErrorDeRed || !(e instanceof ErrorServicio)) { enVuelo = null; break }
      const intentos = (c.intentos ?? 0) + 1
      if (e.deRegla || intentos >= INTENTOS) r.rechazados.push(e.message)
      else {
        quitar = false
        guardarCola(usuario, leerCola(usuario).map((x) => (x.id === c.id ? { ...x, intentos } : x)))
      }
    } finally { enVuelo = null }
    if (!quitar) break
    // Se relee por si mientras tanto se agregó otro cambio; se quita solo el que se acaba de mandar.
    cola = leerCola(usuario).filter((x) => x.id !== c.id)
    guardarCola(usuario, cola)
  }
  r.quedan = leerCola(usuario).length
  return r
}

// Dos pestañas abiertas no mandan la misma cola a la vez (Web Locks donde exista).
export function enviarCola(usuario: string): Promise<ResultadoEnvio> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined
  return locks ? locks.request(claveCola(usuario), () => enviarSinBloqueo(usuario)) : enviarSinBloqueo(usuario)
}

// H-59.b: la última copia buena de los datos, para abrir sin conexión (solo del staff).
export function guardarCopia(usuario: string, datos: Datos) {
  try { localStorage.setItem(claveDatos(usuario), JSON.stringify(datos)) } catch { /* lleno: se sigue sin copia */ }
}

export function leerCopia(usuario: string): Datos | null {
  try {
    const v = JSON.parse(localStorage.getItem(claveDatos(usuario)) ?? 'null') as Datos | null
    // Una copia de una versión anterior no trae `reportes`: se completa vacío.
    return v && Array.isArray(v.tareas) && Array.isArray(v.usuarios) ? { ...v, reportes: Array.isArray(v.reportes) ? v.reportes : [] } : null
  } catch { return null }
}

// H-59.c: al cerrar sesión (por el botón o porque la cuenta se desactivó) no queda nada de esa cuenta en el celular.
export function borrarDeEsteCelular(usuario: string) {
  try { localStorage.removeItem(claveCola(usuario)); localStorage.removeItem(claveDatos(usuario)) } catch { /* ignorar */ }
}
