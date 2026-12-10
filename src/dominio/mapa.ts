// Mapa 3D del campus (spec 09, idea nuestra, S-30). Funciones puras: sin red ni mapa.
import { esAtrasada, esPorVencer, estadoDe, type Tarea } from './tareas'

export interface Punto { lat: number; lng: number }

// Punto «Universidad San Francisco de Quito» de OpenStreetMap (teselas de OpenFreeMap, 22-nov-2026).
export const CENTRO_CAMPUS: Punto = { lat: -0.19688, lng: -78.43592 }
export const RADIO_CAMPUS_KM = 1.5

// Distancia en km entre dos puntos (Haversine).
export function distanciaKm(a: Punto, b: Punto): number {
  const rad = (g: number) => (g * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

// H-30.c: igual que `ubicar_lugar` en la base de datos.
export function dentroDelCampus(p: Punto): boolean {
  if (!Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return false
  if (Math.abs(p.lat) > 90 || Math.abs(p.lng) > 180) return false // Haversine es periódica: lat + 360 daría 0 km
  return distanciaKm(CENTRO_CAMPUS, p) <= RADIO_CAMPUS_KM
}

// Del más urgente al menos urgente (R22). «sinTareas» y «completadas» cuando no hay nada activo.
export type Urgencia = 'vencida' | 'atrasada' | 'porVencer' | 'enEjecucion' | 'pendiente' | 'noAsignado' | 'completadas' | 'sinTareas'
const ORDEN: Urgencia[] = ['vencida', 'atrasada', 'porVencer', 'enEjecucion', 'pendiente', 'noAsignado']
const NOMBRES: Record<Urgencia, [string, string]> = {
  vencida: ['vencida', 'vencidas'], atrasada: ['atrasada', 'atrasadas'], porVencer: ['por vencer', 'por vencer'],
  enEjecucion: ['en ejecución', 'en ejecución'], pendiente: ['pendiente', 'pendientes'], noAsignado: ['sin asignar', 'sin asignar'],
  completadas: ['completada', 'completadas'], sinTareas: ['', ''],
}

export interface ResumenLugar {
  activas: number
  urgencia: Urgencia
  cuantasUrgentes: number
  texto: string // «1 vencida», «2 en ejecución», «Todo completado», «Sin tareas»
  primerVence: string | null // ISO de la que vence antes dentro del estado más urgente (R22)
}

function urgenciaDe(t: Tarea, ahora: number): Urgencia | null {
  const e = estadoDe(t, ahora)
  if (e === 'completada') return null
  if (e === 'vencida') return esAtrasada(t, ahora) ? 'atrasada' : 'vencida'
  if (esPorVencer(t, ahora)) return 'porVencer'
  return e
}

// H-29.b: lo que dice el marcador de un lugar.
export function resumenLugar(tareas: Tarea[], ahora: number): ResumenLugar {
  const vivas = tareas.filter((t) => !t.eliminada)
  const urg = vivas.map((t) => urgenciaDe(t, ahora)).filter((u): u is Urgencia => u !== null)
  if (urg.length === 0) {
    return vivas.length > 0
      ? { activas: 0, urgencia: 'completadas', cuantasUrgentes: 0, texto: 'Todo completado', primerVence: null }
      : { activas: 0, urgencia: 'sinTareas', cuantasUrgentes: 0, texto: 'Sin tareas', primerVence: null }
  }
  const urgencia = ORDEN.find((u) => urg.includes(u))!
  const n = urg.filter((u) => u === urgencia).length
  const primerVence = vivas.filter((t) => urgenciaDe(t, ahora) === urgencia).map((t) => t.vence).sort()[0] ?? null
  return { activas: urg.length, urgencia, cuantasUrgentes: n, texto: `${n} ${NOMBRES[urgencia][n === 1 ? 0 : 1]}`, primerVence }
}

export interface ParteLugar { urgencia: Urgencia; n: number; texto: string }

// H-42.a: cuántas tareas activas hay en cada estado, con texto, de la más urgente a la menos.
export function desgloseLugar(tareas: Tarea[], ahora: number): ParteLugar[] {
  const urg = tareas.filter((t) => !t.eliminada).map((t) => urgenciaDe(t, ahora)).filter((u): u is Urgencia => u !== null)
  return ORDEN.filter((u) => urg.includes(u)).map((u) => {
    const n = urg.filter((x) => x === u).length
    return { urgencia: u, n, texto: `${n} ${NOMBRES[u][n === 1 ? 0 : 1]}` }
  })
}

const RANGO: Urgencia[] = [...ORDEN, 'completadas', 'sinTareas']

// H-41.b, H-42.b: lugares del más urgente al menos urgente (R22). A igual urgencia, primero el lugar
// cuya tarea más urgente vence antes (como el tablero, R22); luego más tareas urgentes, más activas y el nombre.
const msDe = (iso: string | null) => (iso === null ? Infinity : new Date(iso).getTime())
export function lugaresPorUrgencia(lugares: string[], tareasDe: (l: string) => Tarea[], ahora: number): { lugar: string; resumen: ResumenLugar }[] {
  return lugares
    .map((lugar) => ({ lugar, resumen: resumenLugar(tareasDe(lugar), ahora) }))
    .sort((a, b) =>
      RANGO.indexOf(a.resumen.urgencia) - RANGO.indexOf(b.resumen.urgencia) ||
      msDe(a.resumen.primerVence) - msDe(b.resumen.primerVence) ||
      b.resumen.cuantasUrgentes - a.resumen.cuantasUrgentes ||
      b.resumen.activas - a.resumen.activas ||
      a.lugar.localeCompare(b.lugar, 'es'))
}

// H-52.b: referencia para llegar a un lugar («Edificio H, junto a la pagoda»). Vacía la quita.
export const LARGO_REFERENCIA = 120
export function validarReferencia(texto: string): { ok: boolean; motivo: string; referencia: string } {
  const referencia = texto.trim().replace(/\s+/g, ' ')
  if ([...referencia].length > LARGO_REFERENCIA) return { ok: false, motivo: `La referencia tiene como máximo ${LARGO_REFERENCIA} caracteres.`, referencia }
  return { ok: true, motivo: '', referencia }
}
