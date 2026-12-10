// Spec 11 (E14): capa de orientación encima de las reglas. Funciones puras, sin red ni almacenamiento.
// No cambia ninguna regla: solo elige y explica, siguiendo R11, R19, R20, R22 y R24.
import {
  esAtrasada, esPorVencer, estadoDe, minutosRestantes, puedeMarcar, tareaEnEjecucionDe, tareasVisiblesAlStaff, textoRestante, type Tarea,
} from './tareas'

export type TipoAccion = 'continuar' | 'finalizar' | 'terminar' | 'empezar' | 'esperar' | 'alDia'

export interface SiguienteAccion {
  tipo: TipoAccion
  tarea?: Tarea
  titulo: string
  detalle: string
  boton?: string
  hechos: number
  total: number
}

const pasos = (t: Tarea) => ({ hechos: t.pasos.filter((p) => p.hecho).length, total: t.pasos.length })
const faltanPasos = (n: number) => `${n} ${n === 1 ? 'paso' : 'pasos'}`

// H-36: la única cosa que le toca ahora a esta persona del staff.
// Orden: la que ejecuta (R11) > una atrasada que empezó (R20) > la que puede empezar y vence antes (R22).
export function siguienteAccion(tareas: Tarea[], usuarioId: string, ahora: number): SiguienteAccion {
  const mias = tareasVisiblesAlStaff(tareas, usuarioId)
  const enCurso = tareaEnEjecucionDe(mias, usuarioId, ahora)
  if (enCurso) {
    const { hechos, total } = pasos(enCurso)
    const faltan = total - hechos
    if (faltan === 0) {
      return { tipo: 'finalizar', tarea: enCurso, titulo: `Finaliza «${enCurso.titulo}»`, detalle: `Ya marcaste los ${total} pasos. Solo falta finalizarla.`, boton: 'Finalizar', hechos, total }
    }
    return {
      tipo: 'continuar', tarea: enCurso, titulo: `Sigue con «${enCurso.titulo}»`,
      detalle: `Te faltan ${faltan} de ${total} pasos · ${textoRestante(enCurso, ahora)} · ${enCurso.lugar}`, boton: 'Continuar', hechos, total,
    }
  }
  const atrasada = mias
    .filter((t) => esAtrasada(t, ahora) && t.ejecutaPor === usuarioId)
    .sort((a, b) => a.vence.localeCompare(b.vence))[0]
  if (atrasada) {
    const { hechos, total } = pasos(atrasada)
    return {
      tipo: 'terminar', tarea: atrasada, titulo: `Termina «${atrasada.titulo}»`,
      detalle: `Venció, pero como la empezaste aún la puedes terminar. Te faltan ${faltanPasos(total - hechos)}.`, boton: 'Terminar', hechos, total,
    }
  }
  const abiertas = mias.filter((t) => estadoDe(t, ahora) !== 'completada')
  const siguiente = abiertas
    .filter((t) => estadoDe(t, ahora) === 'pendiente' && puedeMarcar(t, tareas, usuarioId, ahora).ok)
    .sort((a, b) => a.vence.localeCompare(b.vence))[0]
  if (siguiente) {
    const { hechos, total } = pasos(siguiente)
    const prisa = esPorVencer(siguiente, ahora) ? `Vence en ${Math.max(1, minutosRestantes(siguiente, ahora))} min` : textoRestante(siguiente, ahora)
    return {
      tipo: 'empezar', tarea: siguiente, titulo: `Lo siguiente: «${siguiente.titulo}»`,
      detalle: `${prisa} · ${siguiente.lugar} · ${faltanPasos(total)}`, boton: 'Empezar', hechos, total,
    }
  }
  if (abiertas.length > 0) {
    const n = abiertas.length
    return {
      tipo: 'esperar', titulo: 'Nada que puedas hacer ahora',
      detalle: `${n === 1 ? 'Tu tarea depende' : `Tus ${n} tareas dependen`} de alguien más: venció y espera nueva fecha, o la está haciendo otra persona. Ábrela para ver el motivo.`,
      hechos: 0, total: 0,
    }
  }
  return { tipo: 'alDia', titulo: 'Estás al día', detalle: 'No tienes nada pendiente. Cuando te asignen una tarea, aparece aquí.', hechos: 0, total: 0 }
}

export interface ResumenPorVencer {
  cantidad: number
  texto: string
}

// H-38: un solo aviso que resume las tareas por vencer (R19), en vez de uno por tarea.
export function resumenPorVencer(tareas: Tarea[], ahora: number): ResumenPorVencer {
  const lista = tareas.filter((t) => !t.eliminada && esPorVencer(t, ahora)).sort((a, b) => a.vence.localeCompare(b.vence))
  if (lista.length === 0) return { cantidad: 0, texto: '' }
  if (lista.length === 1) {
    const t = lista[0]
    return { cantidad: 1, texto: `«${t.titulo}» vence en menos de 1 hora (${textoRestante(t, ahora).toLowerCase()}).` }
  }
  return { cantidad: lista.length, texto: `${lista.length} tareas vencen en menos de 1 hora. La primera, «${lista[0].titulo}» (${textoRestante(lista[0], ahora).toLowerCase()}).` }
}

export type TipoAtencion = 'vencida' | 'sinResponsables' | 'sinEmpezar' | 'atrasada'

export interface ItemAtencion {
  tarea: Tarea
  tipo: TipoAtencion
  motivo: string
  accion: string
}

const ORDEN_ATENCION: TipoAtencion[] = ['vencida', 'sinResponsables', 'sinEmpezar', 'atrasada']

// H-39: lo que necesita una decisión del administrador, con qué hacer en cada caso.
export function atencionAdmin(tareas: Tarea[], ahora: number): ItemAtencion[] {
  const items: ItemAtencion[] = []
  for (const t of tareas) {
    if (t.eliminada) continue
    const e = estadoDe(t, ahora)
    if (e === 'vencida' && !esAtrasada(t, ahora)) {
      items.push({ tarea: t, tipo: 'vencida', motivo: 'Venció sin terminarse', accion: 'Cámbiale la fecha o reasígnala.' })
    } else if (e === 'noAsignado') {
      items.push({ tarea: t, tipo: 'sinResponsables', motivo: 'No tiene responsables', accion: 'Asígnala a alguien del staff.' })
    } else if (e === 'pendiente' && esPorVencer(t, ahora)) {
      items.push({
        tarea: t, tipo: 'sinEmpezar', motivo: `Vence en ${Math.max(1, minutosRestantes(t, ahora))} min y nadie la empezó`,
        accion: 'Avisa a los responsables o reasígnala.',
      })
    } else if (esAtrasada(t, ahora)) {
      items.push({ tarea: t, tipo: 'atrasada', motivo: 'Atrasada: la está terminando quien la empezó', accion: 'Dale seguimiento.' })
    }
  }
  return items.sort((a, b) => ORDEN_ATENCION.indexOf(a.tipo) - ORDEN_ATENCION.indexOf(b.tipo) || a.tarea.vence.localeCompare(b.tarea.vence))
}

// H-37.a: el primer paso sin marcar, o -1 si están todos.
export const indiceSiguientePaso = (t: Tarea) => t.pasos.findIndex((p) => !p.hecho)

// H-40.a: la guía se muestra una vez por perfil y dispositivo.
export const claveGuia = (perfil: 'admin' | 'staff') => `i2h-guia-${perfil}`
