// Spec 17 (H-58): la cola de cambios sin conexión vive en este celular, por usuario.
import { agregarACola, type Cambio } from '../dominio/cola'
import { ErrorDeRed, ErrorServicio, guardarObservaciones, marcarPaso, type Datos } from './servicio'

const claveCola = (usuario: string) => `i2h-cola-${usuario}`
const claveDatos = (usuario: string) => `i2h-datos-${usuario}`

function esCambio(x: unknown): x is Cambio {
  if (!x || typeof x !== 'object') return false
  const c = x as Record<string, unknown>
  if (typeof c.id !== 'string' || typeof c.tareaId !== 'string') return false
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
  } catch { /* sin almacenamiento: queda solo en memoria hasta que se envíe */ }
}

export function encolar(usuario: string, cambio: Cambio): Cambio[] {
  const cola = agregarACola(leerCola(usuario), cambio)
  guardarCola(usuario, cola)
  return cola
}

export interface ResultadoEnvio { enviados: number; rechazados: string[]; quedan: number }

// H-58.b y H-58.d: se envía en orden. Si falla la red, para y lo deja para después.
// Si el servidor no lo acepta, lo descarta y guarda el motivo para avisarlo.
export async function enviarCola(usuario: string): Promise<ResultadoEnvio> {
  let cola = leerCola(usuario)
  const r: ResultadoEnvio = { enviados: 0, rechazados: [], quedan: cola.length }
  while (cola.length) {
    const c = cola[0]
    try {
      if (c.tipo === 'paso') await marcarPaso(c.pasoId, c.hecho)
      else await guardarObservaciones(c.tareaId, c.texto)
      r.enviados++
    } catch (e) {
      if (e instanceof ErrorDeRed || !(e instanceof ErrorServicio)) break
      r.rechazados.push(e.message)
    }
    // Se relee por si mientras tanto se agregó otro cambio; se quita solo el que se acaba de mandar.
    cola = leerCola(usuario).filter((x) => x.id !== c.id)
    guardarCola(usuario, cola)
  }
  r.quedan = cola.length
  return r
}

// H-59.b: la última copia buena de los datos, para abrir sin conexión.
export function guardarCopia(usuario: string, datos: Datos) {
  try { localStorage.setItem(claveDatos(usuario), JSON.stringify(datos)) } catch { /* lleno: se sigue sin copia */ }
}

export function leerCopia(usuario: string): Datos | null {
  try {
    const v = JSON.parse(localStorage.getItem(claveDatos(usuario)) ?? 'null') as Datos | null
    return v && Array.isArray(v.tareas) && Array.isArray(v.usuarios) ? v : null
  } catch { return null }
}

// H-59.c: al cerrar sesión no queda nada de esa cuenta en el celular.
export function borrarDeEsteCelular(usuario: string) {
  try { localStorage.removeItem(claveCola(usuario)); localStorage.removeItem(claveDatos(usuario)) } catch { /* ignorar */ }
}
