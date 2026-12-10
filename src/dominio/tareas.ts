// Reglas de negocio en funciones puras (sin red ni almacenamiento).
// Cada función cita la regla del PRD (R-xx) que implementa.

export type Estado = 'noAsignado' | 'pendiente' | 'enEjecucion' | 'completada' | 'vencida'

export interface Paso {
  id?: string // id en la base de datos (uuid); los pasos nuevos todavía no lo tienen
  texto: string
  hecho: boolean
}

export interface Tarea {
  id: string
  titulo: string
  lugar: string
  vence: string // fecha y hora límite, ISO
  pasos: Paso[]
  responsables: string[] // ids de usuario
  urgente: boolean
  prioridad?: 'alta' | 'normal' | 'baja' // spec 16 (H-54): se muestra y se filtra; no cambia el orden (R22)
  ejecutaPor: string | null // quien marcó el primer paso (R10, R16)
  completadaPor: string | null
  indicaciones: string // R7, N-16: indicación extra del administrador; no es un paso (las observaciones son del staff, R15)
  observaciones: string
  reabiertaVeces?: number // R30, S-28: cuántas veces un administrador la reabrió
  eliminada?: boolean // R23, S-06: se oculta pero no se pierde
  enEdicionPor?: string | null // R13: administrador que la está editando
  completadaAntesPor?: string | null // S-28: quién la había completado antes de reabrirla (registro)
}

export type { Usuario } from './usuarios'

export const LUGARES = [
  'Casa Blanca',
  'Salón Azul',
  'Patio del Da Vinci',
  'Teatro Calderón de la Barca',
  'Teatro Shakespeare',
] // R8

const HORA = 60 * 60 * 1000

export function minutosRestantes(t: Tarea, ahora: number): number {
  return Math.floor((new Date(t.vence).getTime() - ahora) / 60000)
}

// R9, R10: los cinco estados.
export function estadoDe(t: Tarea, ahora: number): Estado {
  if (t.completadaPor) return 'completada'
  if (new Date(t.vence).getTime() <= ahora) return 'vencida'
  if (t.ejecutaPor && t.pasos.some((p) => p.hecho)) return 'enEjecucion' // S-22: reasignada conserva pasos sin quedar en ejecución
  if (t.responsables.length > 0 || t.urgente) return 'pendiente'
  return 'noAsignado'
}

// R9, R20, N-17, S-27: vencida que quien la ejecuta ya había empezado. Esa persona la puede terminar.
export function esAtrasada(t: Tarea, ahora: number): boolean {
  return estadoDe(t, ahora) === 'vencida' && !!t.ejecutaPor && t.pasos.some((p) => p.hecho)
}

// R19: próxima a vencer = falta menos de 1 hora (y no está completada ni vencida).
export function esPorVencer(t: Tarea, ahora: number): boolean {
  const e = estadoDe(t, ahora)
  if (e === 'completada' || e === 'vencida') return false
  return new Date(t.vence).getTime() - ahora < HORA
}

export type Grupo = 'vencidas' | 'atrasadas' | 'porVencer' | 'enEjecucion' | 'pendientes' | 'sinAsignar' | 'completadas'

export const ORDEN_GRUPOS: Grupo[] = [
  'vencidas',
  'atrasadas',
  'porVencer',
  'enEjecucion',
  'pendientes',
  'sinAsignar',
  'completadas',
]

export function grupoDe(t: Tarea, ahora: number): Grupo {
  const e = estadoDe(t, ahora)
  if (e === 'completada') return 'completadas'
  if (e === 'vencida') return esAtrasada(t, ahora) ? 'atrasadas' : 'vencidas'
  if (esPorVencer(t, ahora)) return 'porVencer'
  if (e === 'enEjecucion') return 'enEjecucion'
  if (e === 'pendiente') return 'pendientes'
  return 'sinAsignar'
}

// R22: tablero agrupado y ordenado; dentro de cada grupo, la que vence antes primero.
export function gruposTablero(tareas: Tarea[], ahora: number): Record<Grupo, Tarea[]> {
  const res: Record<Grupo, Tarea[]> = {
    vencidas: [],
    atrasadas: [],
    porVencer: [],
    enEjecucion: [],
    pendientes: [],
    sinAsignar: [],
    completadas: [],
  }
  for (const t of tareas) if (!t.eliminada) res[grupoDe(t, ahora)].push(t)
  for (const g of ORDEN_GRUPOS) res[g].sort((a, b) => a.vence.localeCompare(b.vence))
  return res
}

// R24: el staff solo ve sus tareas asignadas y las urgentes abiertas.
export function tareasVisiblesAlStaff(tareas: Tarea[], usuarioId: string): Tarea[] {
  return tareas.filter((t) => !t.eliminada && (t.responsables.includes(usuarioId) || (t.urgente && t.responsables.length === 0)))
}

// R11: una sola tarea en ejecución por estudiante.
export function tareaEnEjecucionDe(tareas: Tarea[], usuarioId: string, ahora: number): Tarea | undefined {
  return tareas.find((t) => !t.eliminada && t.ejecutaPor === usuarioId && estadoDe(t, ahora) === 'enEjecucion')
}

export interface Permiso {
  ok: boolean
  motivo: string
}

export const MOTIVO_VENCIDA = 'La tarea venció. Un administrador debe cambiarle la fecha.'
export const MOTIVO_ATRASADA_AJENA = 'Está atrasada: solo la puede terminar quien la empezó.'
export const MOTIVO_EN_EDICION = 'Un administrador le está cambiando la fecha. Espera un momento.'
export const MOTIVO_OTRA_PERSONA = 'Otra persona la está ejecutando.'
export const PREFIJO_TERMINA_PRIMERO = 'Termina primero'

// R10, R16, R20, N-17: permiso sobre la tarea misma, sin mirar las otras tareas (R11).
function permisoPropio(t: Tarea, usuarioId: string, ahora: number): Permiso {
  const e = estadoDe(t, ahora)
  if (e === 'completada') return { ok: false, motivo: 'La tarea ya está completada.' }
  if (e === 'vencida') {
    if (!esAtrasada(t, ahora)) return { ok: false, motivo: MOTIVO_VENCIDA }
    if (t.ejecutaPor !== usuarioId) return { ok: false, motivo: MOTIVO_ATRASADA_AJENA }
    // Mientras un administrador le cambia la fecha, no se marca: si no, al guardar se perderían los pasos nuevos (S-22).
    if (t.enEdicionPor) return { ok: false, motivo: MOTIVO_EN_EDICION }
  }
  if (t.ejecutaPor && t.ejecutaPor !== usuarioId && e === 'enEjecucion') {
    return { ok: false, motivo: MOTIVO_OTRA_PERSONA }
  }
  return { ok: true, motivo: '' }
}

// R10, R11, R16, R20: cuándo un estudiante puede marcar un paso.
export function puedeMarcar(t: Tarea, tareas: Tarea[], usuarioId: string, ahora: number): Permiso {
  const propio = permisoPropio(t, usuarioId, ahora)
  if (!propio.ok) return propio
  const otra = tareaEnEjecucionDe(tareas, usuarioId, ahora)
  if (otra && otra.id !== t.id) {
    return { ok: false, motivo: `${PREFIJO_TERMINA_PRIMERO} «${otra.titulo}».` }
  }
  return { ok: true, motivo: '' }
}

// N-17, S-27: en una atrasada no se desmarca el último paso marcado; si no, la persona perdería
// el permiso de terminarla y la tarea quedaría vencida sin vuelta atrás.
export function puedeDesmarcar(t: Tarea, indice: number, ahora: number): boolean {
  if (!t.pasos[indice]?.hecho || !esAtrasada(t, ahora)) return true
  return t.pasos.filter((p) => p.hecho).length > 1
}

// R14, N-17: puede finalizar si tiene todo marcado y la tarea es suya. R11 no aplica aquí: la base de datos
// deja cerrar una atrasada aunque la persona ya tenga otra en ejecución (S-27), porque ya no marca nada.
export function puedeFinalizarComo(t: Tarea, usuarioId: string, ahora: number): Permiso {
  if (!puedeFinalizar(t)) return { ok: false, motivo: 'Faltan pasos por marcar.' }
  const propio = permisoPropio(t, usuarioId, ahora)
  if (!propio.ok) return propio
  if (t.ejecutaPor !== usuarioId) return { ok: false, motivo: 'Solo quien la está ejecutando puede finalizarla.' }
  return { ok: true, motivo: '' }
}

// R10: marcar un paso; el primero pone la tarea en ejecución y registra quién la ejecuta.
export function marcarPaso(t: Tarea, indice: number, usuarioId: string): Tarea {
  const pasos = t.pasos.map((p, i) => (i === indice ? { ...p, hecho: !p.hecho } : p))
  const ejecutaPor = pasos.some((p) => p.hecho) ? (t.ejecutaPor ?? usuarioId) : null
  return { ...t, pasos, ejecutaPor }
}

// R14: finalizar solo con todos los pasos marcados.
export function puedeFinalizar(t: Tarea): boolean {
  return t.pasos.length > 0 && t.pasos.every((p) => p.hecho)
}

export function finalizar(t: Tarea, usuarioId: string): Tarea {
  if (!puedeFinalizar(t)) return t
  return { ...t, completadaPor: usuarioId }
}

// R12: una tarea en ejecución queda bloqueada para los administradores.
export function estaBloqueada(t: Tarea, ahora: number): boolean {
  return estadoDe(t, ahora) === 'enEjecucion'
}

// R29: avisar si el estudiante ya tiene otra tarea que vence a la misma hora.
export function choqueDeHora(tareas: Tarea[], usuarioId: string, vence: string, ahora: number, excluirId?: string): Tarea | undefined {
  const minuto = (iso: string) => Math.floor(new Date(iso).getTime() / 60000) // las tareas se crean con precisión de minuto
  const hora = minuto(vence)
  return tareas.find(
    (t) =>
      t.id !== excluirId &&
      !t.eliminada &&
      t.responsables.includes(usuarioId) &&
      estadoDe(t, ahora) !== 'completada' &&
      minuto(t.vence) === hora,
  )
}

// R21: texto del contador de tiempo restante.
export function textoRestante(t: Tarea, ahora: number): string {
  if (new Date(t.vence).getTime() <= ahora) return esAtrasada(t, ahora) ? 'Atrasada: la termina quien la empezó' : 'Venció'
  const min = minutosRestantes(t, ahora)
  if (min < 1) return 'Falta menos de 1 min'
  if (min < 60) return `Faltan ${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `Faltan ${h} h` : `Faltan ${h} h ${m} min`
}

// R12, R13, R23: cuándo un administrador puede editar una tarea.
export function puedeEditar(t: Tarea, ahora: number, adminId: string): Permiso & { editaOtro?: string } {
  const e = estadoDe(t, ahora)
  if (e === 'completada') return { ok: false, motivo: 'Una tarea completada no se edita: queda como registro.' }
  if (e === 'enEjecucion') return { ok: false, motivo: 'Está en ejecución: nadie la puede editar ni borrar hasta que termine.' }
  if (t.enEdicionPor && t.enEdicionPor !== adminId) return { ok: false, motivo: 'Otro administrador la está editando.', editaOtro: t.enEdicionPor }
  return { ok: true, motivo: '' }
}

// R12, R13, R23: cuándo se puede eliminar.
export function puedeEliminar(t: Tarea, ahora: number, adminId: string): Permiso {
  if (estadoDe(t, ahora) === 'completada') return { ok: false, motivo: 'Las completadas no se borran: quedan como registro.' }
  return puedeEditar(t, ahora, adminId)
}

// S-06: eliminar la oculta sin perderla.
export function eliminarTarea(t: Tarea): Tarea {
  return { ...t, eliminada: true, enEdicionPor: null }
}

export interface CambiosTarea {
  prioridad?: 'alta' | 'normal' | 'baja'
  titulo: string
  lugar: string
  vence: string
  pasos: Paso[]
  responsables: string[]
  urgente: boolean
}

// R20, S-22: al editar una vencida (cambiar fecha o reasignar) vuelve a pendiente o no asignada y conserva los pasos.
export function aplicarEdicion(t: Tarea, c: CambiosTarea, ahora: number): Tarea {
  const eraVencida = estadoDe(t, ahora) === 'vencida'
  return { ...t, ...c, ejecutaPor: eraVencida ? null : t.ejecutaPor, enEdicionPor: null }
}

// R8: agregar un lugar a la lista.
export function agregarLugar(lugares: string[], nombre: string): { ok: boolean; motivo: string; lugares: string[] } {
  const limpio = nombre.trim().replace(/\s+/g, ' ')
  if (!limpio) return { ok: false, motivo: 'Escribe el nombre del lugar.', lugares }
  if ([...limpio].length > 60) return { ok: false, motivo: 'El nombre del lugar tiene como máximo 60 caracteres.', lugares }
  if (lugares.some((l) => l.toLowerCase() === limpio.toLowerCase())) return { ok: false, motivo: 'Ese lugar ya está en la lista.', lugares }
  return { ok: true, motivo: '', lugares: [...lugares, limpio] }
}

const MAX_LUGAR = 60
const MAX_INDICACIONES = 1000

// R8, N-14, S-26: el lugar escrito con «Otro». Si ya existe (sin importar mayúsculas ni espacios) se usa el de la lista.
export function resolverLugar(lugares: string[], escrito: string): { ok: boolean; motivo: string; lugar: string; nuevo: boolean } {
  const limpio = escrito.trim().replace(/\s+/g, ' ')
  if (!limpio) return { ok: false, motivo: 'Escribe el nombre del lugar.', lugar: '', nuevo: false }
  if ([...limpio].length > MAX_LUGAR) return { ok: false, motivo: `El nombre del lugar tiene como máximo ${MAX_LUGAR} caracteres.`, lugar: '', nuevo: false }
  const existente = lugares.find((l) => l.toLowerCase() === limpio.toLowerCase())
  return existente ? { ok: true, motivo: '', lugar: existente, nuevo: false } : { ok: true, motivo: '', lugar: limpio, nuevo: true }
}

// R7, N-16: indicaciones adicionales, opcionales.
export function validarIndicaciones(texto: string): { ok: boolean; motivo: string; texto: string } {
  const limpio = texto.trim()
  if ([...limpio].length > MAX_INDICACIONES) return { ok: false, motivo: `Las indicaciones tienen como máximo ${MAX_INDICACIONES} caracteres.`, texto: limpio }
  return { ok: true, motivo: '', texto: limpio }
}

// R30, S-28: reabrir una tarea completada.
export function puedeReabrir(t: Tarea): Permiso {
  if (t.eliminada) return { ok: false, motivo: 'La tarea ya no existe.' }
  if (!t.completadaPor) return { ok: false, motivo: 'Solo se reabre una tarea completada.' }
  return { ok: true, motivo: '' }
}

// Recorta solo espacios, tabuladores y saltos de línea, igual que `btrim(x, E' \t\r\n')` en la base de datos.
export const recortar = (s: string) => s.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, '')

// Une la aclaración a las indicaciones, igual que la función `reabrir_tarea` de la base de datos.
export function indicacionesConAclaracion(indicaciones: string, aclaracion: string): string {
  const a = recortar(aclaracion)
  if (!a) return indicaciones
  return indicaciones ? `${indicaciones}\n\nAclaración: ${a}` : `Aclaración: ${a}`
}

// `activo` dice si un responsable sigue activo: los desactivados salen de la tarea al reabrirla (C-08, S-24).
export function reabrir(
  t: Tarea, vence: string, aclaracion: string, ahora: number, activo: (id: string) => boolean = () => true,
): { ok: boolean; motivo: string; tarea: Tarea } {
  const p = puedeReabrir(t)
  if (!p.ok) return { ...p, tarea: t }
  const fecha = new Date(vence).getTime()
  if (Number.isNaN(fecha) || fecha <= ahora) return { ok: false, motivo: 'Elige una fecha y hora futuras.', tarea: t }
  const indicaciones = indicacionesConAclaracion(t.indicaciones, aclaracion)
  if ([...indicaciones].length > MAX_INDICACIONES) return { ok: false, motivo: `Las indicaciones con la aclaración pasan de ${MAX_INDICACIONES} caracteres.`, tarea: t }
  return {
    ok: true, motivo: '',
    tarea: {
      ...t, vence, indicaciones, completadaPor: null, completadaAntesPor: t.completadaPor, ejecutaPor: null, enEdicionPor: null,
      responsables: t.responsables.filter(activo),
      pasos: t.pasos.map((x) => ({ ...x, hecho: false })), reabiertaVeces: (t.reabiertaVeces ?? 0) + 1,
    },
  }
}
