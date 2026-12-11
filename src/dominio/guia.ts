// Spec 11 (E14): capa de orientación encima de las reglas. Funciones puras, sin red ni almacenamiento.
// No cambia ninguna regla: solo elige y explica, siguiendo R11, R19, R20, R22 y R24.
import { reportesDe, sinVer, type Reporte } from './reportes'
import {
  MOTIVO_ATRASADA_AJENA, MOTIVO_EN_EDICION, MOTIVO_OTRA_PERSONA, MOTIVO_VENCIDA, PREFIJO_TERMINA_PRIMERO,
  esAtrasada, esPorVencer, estadoDe, minutosRestantes, puedeFinalizarComo, puedeMarcar, tareaEnEjecucionDe, tareasVisiblesAlStaff, textoRestante, type Tarea,
} from './tareas'

export const MOTIVO_SIN_CONEXION = 'Sin conexión: no se puede guardar.'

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
  // Mientras un administrador le cambia la fecha no se puede tocar (S-22), así que no se propone.
  const atrasada = mias
    .filter((t) => esAtrasada(t, ahora) && t.ejecutaPor === usuarioId && !t.enEdicionPor)
    .sort((a, b) => a.vence.localeCompare(b.vence))[0]
  if (atrasada) {
    const { hechos, total } = pasos(atrasada)
    if (hechos === total) {
      return { tipo: 'finalizar', tarea: atrasada, titulo: `Finaliza «${atrasada.titulo}»`, detalle: `Venció, pero ya marcaste los ${total} pasos. Solo falta finalizarla.`, boton: 'Finalizar', hechos, total }
    }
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
    // S-22: una reasignada puede traer pasos ya marcados.
    const cuanto = hechos > 0 ? `faltan ${total - hechos} de ${total} pasos` : faltanPasos(total)
    return {
      tipo: 'empezar', tarea: siguiente, titulo: `Lo siguiente: «${siguiente.titulo}»`,
      detalle: `${prisa} · ${siguiente.lugar} · ${cuanto}`, boton: hechos > 0 ? 'Seguir' : 'Empezar', hechos, total,
    }
  }
  // Solo cuentan las suyas: una urgente sin responsables que hace otro, o que venció, no le impide estar al día (R24).
  const propias = abiertas.filter((t) => t.responsables.includes(usuarioId))
  if (propias.length > 0) {
    const n = propias.length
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
  return { cantidad: lista.length, texto: `${lista.length} tareas vencen en menos de 1 hora. La primera, en ${Math.max(1, minutosRestantes(lista[0], ahora))} min.` }
}

export type TipoAtencion = 'problema' | 'vencida' | 'sinResponsables' | 'sinEmpezar' | 'atrasada'

export interface ItemAtencion {
  tarea: Tarea
  tipo: TipoAtencion
  motivo: string
  accion: string
}

const ORDEN_ATENCION: TipoAtencion[] = ['problema', 'vencida', 'sinResponsables', 'sinEmpezar', 'atrasada']

// H-39: lo que necesita una decisión del administrador, con qué hacer en cada caso.
export function atencionAdmin(tareas: Tarea[], ahora: number, reportes: Reporte[] = [], nombreDe: (id: string) => string | undefined = () => ''): ItemAtencion[] {
  const items: ItemAtencion[] = []
  for (const t of tareas) {
    if (t.eliminada) continue
    const e = estadoDe(t, ahora)
    // H-61.a (R32): un aviso del staff sin ver pide atención sea cual sea el estado, mientras la tarea siga abierta.
    const nuevo = e === 'completada' ? undefined : reportesDe(sinVer(reportes, t.id), t.id)[0]
    if (nuevo) items.push({ tarea: t, tipo: 'problema', motivo: `${nombreDe(nuevo.autorId) || 'Alguien del staff'} reportó un problema: «${nuevo.texto}»`, accion: 'Léelo y márcalo como visto.' })
    if (e === 'vencida' && !esAtrasada(t, ahora)) {
      items.push({ tarea: t, tipo: 'vencida', motivo: 'Venció sin terminarse', accion: 'Cámbiale la fecha o reasígnala.' })
    } else if (e === 'noAsignado') {
      items.push({ tarea: t, tipo: 'sinResponsables', motivo: 'No tiene responsables', accion: 'Asígnala a alguien del staff.' })
    } else if (e === 'pendiente' && esPorVencer(t, ahora)) {
      const min = Math.max(1, minutosRestantes(t, ahora))
      const sinNadie = t.responsables.length === 0 // urgente que nadie tomó (R24)
      const detenida = t.pasos.some((p) => p.hecho) // S-22: reasignada con pasos marcados
      items.push({
        tarea: t, tipo: 'sinEmpezar',
        motivo: sinNadie ? `Vence en ${min} min y nadie la tomó` : detenida ? `Vence en ${min} min y está detenida` : `Vence en ${min} min y nadie la empezó`,
        accion: sinNadie ? 'Asígnala a alguien del staff.' : 'Avisa a los responsables o reasígnala.',
      })
    } else if (esAtrasada(t, ahora)) {
      items.push({ tarea: t, tipo: 'atrasada', motivo: 'Atrasada: la está terminando quien la empezó', accion: 'Dale seguimiento.' })
    }
  }
  return items.sort((a, b) => ORDEN_ATENCION.indexOf(a.tipo) - ORDEN_ATENCION.indexOf(b.tipo) || a.tarea.vence.localeCompare(b.tarea.vence))
}

// H-37.a: el primer paso sin marcar, o -1 si están todos.
export const indiceSiguientePaso = (t: Tarea) => t.pasos.findIndex((p) => !p.hecho)

// H-37.c: qué hacer cuando no se puede marcar una tarea, en lenguaje simple. Recibe el motivo de puedeMarcar
// y si igual la puede finalizar (N-17, S-27: una atrasada propia completa se cierra aunque tenga otra en ejecución).
export function queHacerSi(motivo: string, puedeFinalizarYa = false): string {
  if (motivo === MOTIVO_SIN_CONEXION) return 'Revisa tu internet. Cuando vuelva, podrás seguir.'
  if (puedeFinalizarYa) return 'Ya marcaste todos los pasos: puedes finalizarla abajo.'
  if (motivo.startsWith(PREFIJO_TERMINA_PRIMERO)) return 'Solo puedes tener una tarea en ejecución. Termina esa y vuelve aquí.'
  if (motivo === MOTIVO_VENCIDA) return 'No tienes que hacer nada. Si es importante, avísale a un administrador.'
  if (motivo === MOTIVO_ATRASADA_AJENA) return 'No tienes que hacer nada: la termina quien la empezó.'
  if (motivo === MOTIVO_OTRA_PERSONA) return 'No tienes que hacer nada. Si necesita ayuda, llámala.'
  if (motivo === MOTIVO_EN_EDICION) return 'Vuelve a intentar en un momento.'
  return ''
}

// H-37.b, H-37.c: el botón de finalizar se muestra si puede marcar, si puede finalizar ya o si solo falta la conexión.
// Si no puede hacer nada con la tarea, basta el motivo de arriba.
export function mostrarFinalizar(t: Tarea, tareas: Tarea[], usuarioId: string, ahora: number, conectado: boolean): boolean {
  if (estadoDe(t, ahora) === 'completada') return false
  if (!conectado) return true
  return puedeMarcar(t, tareas, usuarioId, ahora).ok || puedeFinalizarComo(t, usuarioId, ahora).ok
}
