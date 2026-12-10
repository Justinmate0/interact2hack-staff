// Spec 17 (R27 con S-34): cambios del staff hechos sin conexión, a la espera de enviarse. Funciones puras.
import { marcarPaso, type Tarea } from './tareas'

// `antes` es el valor que había antes del primer cambio sin enviar; `intentos` cuenta rechazos dudosos (ver datos/cola.ts).
export type Cambio =
  | { tipo: 'paso'; id: string; tareaId: string; pasoId: string; hecho: boolean; antes?: boolean; cuando: number; intentos?: number }
  | { tipo: 'observaciones'; id: string; tareaId: string; texto: string; antes?: string; cuando: number; intentos?: number }

// Lo que manda la pantalla; el id y la hora los pone datos/cola.ts.
export type CambioNuevo =
  | { tipo: 'paso'; tareaId: string; pasoId: string; hecho: boolean; antes: boolean }
  | { tipo: 'observaciones'; tareaId: string; texto: string; antes: string }

// Pasado este tiempo sin poder enviarse, un cambio ya no se manda: la tarea pudo cambiar mucho (H-58.d).
export const VIDA_CAMBIO = 24 * 60 * 60 * 1000

const clave = (c: Cambio) => (c.tipo === 'paso' ? `paso:${c.pasoId}` : `obs:${c.tareaId}`)
const valor = (c: Cambio) => (c.tipo === 'paso' ? c.hecho : c.texto)

// H-58.b: un solo cambio por paso y uno de observaciones por tarea; el último gana y va al final.
// Si el último vuelve al valor de antes, el cambio se anula (no se manda nada).
// `enVuelo` es el id que se está enviando en este momento: ese no se toca, el nuevo va detrás.
export function agregarACola(cola: Cambio[], cambio: Cambio, enVuelo?: string | null): Cambio[] {
  const k = clave(cambio)
  const previo = cola.find((c) => clave(c) === k && c.id !== enVuelo)
  const enviandose = cola.some((c) => clave(c) === k && c.id === enVuelo)
  const antes = previo ? previo.antes : cambio.antes
  const resto = cola.filter((c) => c !== previo)
  if (!enviandose && antes !== undefined && antes === valor(cambio)) return resto
  return [...resto, { ...cambio, antes } as Cambio]
}

// H-58.a: lo que llegó del servidor con los cambios pendientes encima, en orden.
// No se toca una tarea completada ni una que ya ejecuta otra persona: ahí decide el servidor (H-58.d).
export function aplicarCola(tareas: Tarea[], cola: Cambio[], usuarioId: string): Tarea[] {
  if (cola.length === 0) return tareas
  return tareas.map((t) => {
    const mios = cola.filter((c) => c.tareaId === t.id)
    const deOtro = !!t.ejecutaPor && t.ejecutaPor !== usuarioId && t.pasos.some((p) => p.hecho)
    if (mios.length === 0 || t.completadaPor || deOtro) return t
    return mios.reduce((x, c) => {
      if (c.tipo === 'observaciones') return { ...x, observaciones: c.texto }
      const i = x.pasos.findIndex((p) => p.id === c.pasoId)
      return i < 0 || x.pasos[i].hecho === c.hecho ? x : marcarPaso(x, i, usuarioId)
    }, t)
  })
}

export const vigentes = (cola: Cambio[], ahora: number) => cola.filter((c) => ahora - c.cuando < VIDA_CAMBIO)

export const textoPendientes = (n: number) => (n === 1 ? '1 cambio por enviar' : `${n} cambios por enviar`)
