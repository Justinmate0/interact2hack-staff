// Spec 17 (R27 con S-34): cambios del staff hechos sin conexión, a la espera de enviarse. Funciones puras.
import { marcarPaso, type Tarea } from './tareas'

export type Cambio =
  | { tipo: 'paso'; id: string; tareaId: string; pasoId: string; hecho: boolean; cuando: number }
  | { tipo: 'observaciones'; id: string; tareaId: string; texto: string; cuando: number }

const clave = (c: Cambio) => (c.tipo === 'paso' ? `paso:${c.pasoId}` : `obs:${c.tareaId}`)

// H-58.b: un solo cambio por paso y uno de observaciones por tarea; el último gana y va al final.
// Las funciones del servidor ponen el valor (no lo alternan), así que enviar dos veces da lo mismo.
export function agregarACola(cola: Cambio[], cambio: Cambio): Cambio[] {
  const k = clave(cambio)
  return [...cola.filter((c) => clave(c) !== k), cambio]
}

// H-58.a: lo que llegó del servidor con los cambios pendientes encima, en orden.
// Una tarea que el servidor ya tiene completada no se toca (la decisión es del servidor, H-58.d).
export function aplicarCola(tareas: Tarea[], cola: Cambio[], usuarioId: string): Tarea[] {
  if (cola.length === 0) return tareas
  return tareas.map((t) => {
    const mios = cola.filter((c) => c.tareaId === t.id)
    if (mios.length === 0 || t.completadaPor) return t
    return mios.reduce((x, c) => {
      if (c.tipo === 'observaciones') return { ...x, observaciones: c.texto }
      const i = x.pasos.findIndex((p) => p.id === c.pasoId)
      return i < 0 || x.pasos[i].hecho === c.hecho ? x : marcarPaso(x, i, usuarioId)
    }, t)
  })
}

// H-58.c: cuántos cambios esperan en cada tarea.
export function contarPorTarea(cola: Cambio[]): Record<string, number> {
  const r: Record<string, number> = {}
  for (const c of cola) r[c.tareaId] = (r[c.tareaId] ?? 0) + 1
  return r
}

export const textoPendientes = (n: number) => (n === 1 ? '1 cambio por enviar' : `${n} cambios por enviar`)
