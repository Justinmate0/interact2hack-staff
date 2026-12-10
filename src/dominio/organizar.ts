// Spec 16: buscar, agrupar por tiempo y armar enlaces para llegar. Funciones puras.
import type { Punto } from './mapa'
import { esPorVencer, estadoDe, gruposTablero, ORDEN_GRUPOS, type Tarea } from './tareas'

export type Prioridad = 'alta' | 'normal' | 'baja'
export const PRIORIDADES: Prioridad[] = ['alta', 'normal', 'baja']

// H-54.b (R18 con S-33): qué marca de prioridad lleva una tarea. Las completadas ya no la muestran.
export function marcaPrioridad(t: Tarea, ahora: number): 'alta' | 'baja' | null {
  if (estadoDe(t, ahora) === 'completada') return null
  return t.prioridad === 'alta' || t.prioridad === 'baja' ? t.prioridad : null
}

// H-54.c: las de prioridad alta sin completar, en el mismo orden del tablero (R22): por grupo y por vencimiento.
export function prioridadAltaActiva(tareas: Tarea[], ahora: number): Tarea[] {
  const grupos = gruposTablero(tareas, ahora)
  return ORDEN_GRUPOS.filter((g) => g !== 'completadas').flatMap((g) => grupos[g]).filter((t) => marcaPrioridad(t, ahora) === 'alta')
}

// H-55.a: sin tildes, sin mayúsculas y con un solo espacio entre palabras.
export function normalizar(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

// H-55.a: cada palabra buscada debe aparecer en el título, el lugar o el nombre de un responsable.
export function buscarTareas(tareas: Tarea[], texto: string, nombreDe: (id: string) => string | undefined): Tarea[] {
  const palabras = normalizar(texto).split(' ').filter(Boolean)
  if (palabras.length === 0) return tareas
  return tareas.filter((t) => {
    const pajar = normalizar([t.titulo, t.lugar, ...t.responsables.map((id) => nombreDe(id) ?? '')].join(' '))
    return palabras.every((p) => pajar.includes(p))
  })
}

// H-56: «Mi día» agrupa por cuándo vence (patrón «Hoy / Próximo» de Asana y «My Day» de Planner).
export type GrupoTiempo = 'vencidas' | 'proximaHora' | 'hoy' | 'masAdelante'
export const ORDEN_TIEMPO: GrupoTiempo[] = ['vencidas', 'proximaHora', 'hoy', 'masAdelante']
export const TITULO_TIEMPO: Record<GrupoTiempo, string> = {
  vencidas: 'Vencidas y atrasadas', proximaHora: 'En la próxima hora', hoy: 'Hoy', masAdelante: 'Más adelante',
}

export function grupoTiempo(t: Tarea, ahora: number): GrupoTiempo {
  if (estadoDe(t, ahora) === 'vencida') return 'vencidas' // incluye las atrasadas
  if (esPorVencer(t, ahora)) return 'proximaHora' // R19: falta menos de 1 hora (una completada nunca lo es)
  const vence = new Date(t.vence)
  const hoy = new Date(ahora)
  const mismoDia = vence.getFullYear() === hoy.getFullYear() && vence.getMonth() === hoy.getMonth() && vence.getDate() === hoy.getDate()
  return mismoDia ? 'hoy' : 'masAdelante'
}

export function agruparPorTiempo(tareas: Tarea[], ahora: number): { grupo: GrupoTiempo; tareas: Tarea[] }[] {
  return ORDEN_TIEMPO
    .map((grupo) => ({ grupo, tareas: tareas.filter((t) => grupoTiempo(t, ahora) === grupo).sort((a, b) => Date.parse(a.vence) - Date.parse(b.vence)) }))
    .filter((g) => g.tareas.length > 0)
}

// H-57.a: URLs universales (abren la app si está instalada), a pie.
export function enlacesComoLlegar(p: Punto): { google: string; apple: string; waze: string } {
  const destino = encodeURIComponent(`${p.lat},${p.lng}`)
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${destino}&travelmode=walking`,
    apple: `https://maps.apple.com/?daddr=${destino}&dirflg=w`,
    waze: `https://waze.com/ul?ll=${destino}&navigate=yes`,
  }
}
