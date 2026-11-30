// Reglas de negocio en funciones puras (sin red ni almacenamiento).
// Cada función cita la regla del PRD (R-xx) que implementa.

export type Estado = 'noAsignado' | 'pendiente' | 'enEjecucion' | 'completada' | 'vencida'

export interface Paso {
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
  ejecutaPor: string | null // quien marcó el primer paso (R10, R16)
  completadaPor: string | null
  observaciones: string
}

export interface Usuario {
  id: string
  nombre: string
  telefono: string
  perfil: 'admin' | 'staff'
}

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
  if (t.pasos.some((p) => p.hecho)) return 'enEjecucion'
  if (t.responsables.length > 0 || t.urgente) return 'pendiente'
  return 'noAsignado'
}

// R19: próxima a vencer = falta menos de 1 hora (y no está completada ni vencida).
export function esPorVencer(t: Tarea, ahora: number): boolean {
  const e = estadoDe(t, ahora)
  if (e === 'completada' || e === 'vencida') return false
  return new Date(t.vence).getTime() - ahora < HORA
}

export type Grupo = 'vencidas' | 'porVencer' | 'enEjecucion' | 'pendientes' | 'sinAsignar' | 'completadas'

export const ORDEN_GRUPOS: Grupo[] = [
  'vencidas',
  'porVencer',
  'enEjecucion',
  'pendientes',
  'sinAsignar',
  'completadas',
]

export function grupoDe(t: Tarea, ahora: number): Grupo {
  const e = estadoDe(t, ahora)
  if (e === 'completada') return 'completadas'
  if (e === 'vencida') return 'vencidas'
  if (esPorVencer(t, ahora)) return 'porVencer'
  if (e === 'enEjecucion') return 'enEjecucion'
  if (e === 'pendiente') return 'pendientes'
  return 'sinAsignar'
}

// R22: tablero agrupado y ordenado; dentro de cada grupo, la que vence antes primero.
export function gruposTablero(tareas: Tarea[], ahora: number): Record<Grupo, Tarea[]> {
  const res: Record<Grupo, Tarea[]> = {
    vencidas: [],
    porVencer: [],
    enEjecucion: [],
    pendientes: [],
    sinAsignar: [],
    completadas: [],
  }
  for (const t of tareas) res[grupoDe(t, ahora)].push(t)
  for (const g of ORDEN_GRUPOS) res[g].sort((a, b) => a.vence.localeCompare(b.vence))
  return res
}

// R24: el staff solo ve sus tareas asignadas y las urgentes abiertas.
export function tareasVisiblesAlStaff(tareas: Tarea[], usuarioId: string): Tarea[] {
  return tareas.filter((t) => t.responsables.includes(usuarioId) || (t.urgente && t.responsables.length === 0))
}

// R11: una sola tarea en ejecución por estudiante.
export function tareaEnEjecucionDe(tareas: Tarea[], usuarioId: string, ahora: number): Tarea | undefined {
  return tareas.find((t) => t.ejecutaPor === usuarioId && estadoDe(t, ahora) === 'enEjecucion')
}

export interface Permiso {
  ok: boolean
  motivo: string
}

// R10, R11, R16, R20: cuándo un estudiante puede marcar un paso.
export function puedeMarcar(t: Tarea, tareas: Tarea[], usuarioId: string, ahora: number): Permiso {
  const e = estadoDe(t, ahora)
  if (e === 'completada') return { ok: false, motivo: 'La tarea ya está completada.' }
  if (e === 'vencida') return { ok: false, motivo: 'La tarea venció. Un administrador debe cambiarle la fecha.' }
  if (t.ejecutaPor && t.ejecutaPor !== usuarioId && e === 'enEjecucion') {
    return { ok: false, motivo: 'Otra persona la está ejecutando.' }
  }
  const otra = tareaEnEjecucionDe(tareas, usuarioId, ahora)
  if (otra && otra.id !== t.id) {
    return { ok: false, motivo: `Termina primero «${otra.titulo}».` }
  }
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
export function choqueDeHora(tareas: Tarea[], usuarioId: string, vence: string, ahora: number): Tarea | undefined {
  const minuto = (iso: string) => Math.floor(new Date(iso).getTime() / 60000) // las tareas se crean con precisión de minuto
  const hora = minuto(vence)
  return tareas.find(
    (t) =>
      t.responsables.includes(usuarioId) &&
      estadoDe(t, ahora) !== 'completada' &&
      minuto(t.vence) === hora,
  )
}

// R21: texto del contador de tiempo restante.
export function textoRestante(t: Tarea, ahora: number): string {
  const min = minutosRestantes(t, ahora)
  if (min <= 0) return 'Venció'
  if (min < 60) return `Faltan ${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m === 0 ? `Faltan ${h} h` : `Faltan ${h} h ${m} min`
}
