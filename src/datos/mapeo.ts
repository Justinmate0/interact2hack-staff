// Convierte filas de la base de datos (snake_case) a los tipos del dominio (camelCase).
// Es una función pura: sin red. Tiene pruebas en mapeo.test.ts.
import type { Paso, Tarea } from '../dominio/tareas'
import type { Perfil, Rango, Usuario } from '../dominio/usuarios'
import type { Reporte } from '../dominio/reportes'

export interface FilaPerfil {
  id: string
  nombre: string
  correo: string
  telefono: string
  perfil: Perfil
  master: boolean
  activo: boolean
  disponibilidad: (Rango | null)[] | null
  entrega: 'correo' | 'persona'
  foto?: string | null // ruta en el bucket privado `avatares`; la URL firmada la pone el servicio
}
export interface FilaLugar { id: string; nombre: string; lat?: number | null; lng?: number | null; referencia?: string | null }
export interface FilaTarea {
  id: string
  titulo: string
  lugar_id: string
  vence: string
  urgente: boolean
  prioridad?: 'alta' | 'normal' | 'baja'
  ejecuta_por: string | null
  completada_por: string | null
  completada_antes_por?: string | null
  indicaciones: string
  reabierta_veces?: number
  observaciones: string
  eliminada: boolean
  en_edicion_por: string | null
  en_edicion_desde: string | null
}
export interface FilaPaso { id: string; tarea_id: string; orden: number; texto: string; hecho: boolean; quitado: boolean }
export interface FilaResponsable { tarea_id: string; usuario_id: string; quitado: boolean }

export interface FilasTodas {
  perfiles: FilaPerfil[]
  lugares: FilaLugar[]
  tareas: FilaTarea[]
  pasos: FilaPaso[]
  responsables: FilaResponsable[]
}

// R13: el candado de edición vence a los 10 minutos (igual que en la base de datos).
export const MINUTOS_CANDADO = 10

export function aUsuario(f: FilaPerfil): Usuario {
  return {
    id: f.id, nombre: f.nombre, correo: f.correo, telefono: f.telefono, perfil: f.perfil,
    activo: f.activo, master: f.master || undefined, entrega: f.entrega,
    disponibilidad: f.disponibilidad ?? undefined, foto: null,
  }
}

export function aTareas(f: FilasTodas, ahora: number): Tarea[] {
  const lugar = new Map(f.lugares.map((l) => [l.id, l.nombre]))
  const pasosDe = new Map<string, FilaPaso[]>()
  for (const p of f.pasos) if (!p.quitado) pasosDe.set(p.tarea_id, [...(pasosDe.get(p.tarea_id) ?? []), p])
  const respDe = new Map<string, string[]>()
  for (const r of f.responsables) if (!r.quitado) respDe.set(r.tarea_id, [...(respDe.get(r.tarea_id) ?? []), r.usuario_id])
  return f.tareas.map((t) => {
    const vigente = t.en_edicion_por && t.en_edicion_desde && ahora - new Date(t.en_edicion_desde).getTime() < MINUTOS_CANDADO * 60000
    const pasos: Paso[] = (pasosDe.get(t.id) ?? []).sort((a, b) => a.orden - b.orden).map((p) => ({ id: p.id, texto: p.texto, hecho: p.hecho }))
    return {
      id: t.id, titulo: t.titulo, lugar: lugar.get(t.lugar_id) ?? '', vence: t.vence, pasos,
      responsables: respDe.get(t.id) ?? [], urgente: t.urgente, prioridad: t.prioridad ?? 'normal', ejecutaPor: t.ejecuta_por,
      completadaPor: t.completada_por, indicaciones: t.indicaciones ?? '', reabiertaVeces: t.reabierta_veces ?? 0, completadaAntesPor: t.completada_antes_por ?? null, observaciones: t.observaciones, eliminada: t.eliminada,
      enEdicionPor: vigente ? t.en_edicion_por : null,
    }
  })
}

// Spec 18 (R32): filas de `reportes` al dominio, del más nuevo al más viejo.
export interface FilaReporte { id: string; tarea_id: string; autor_id: string; texto: string; creado_en: string; visto_por: string | null; visto_en: string | null }
export function aReportes(filas: FilaReporte[]): Reporte[] {
  return filas
    .map((f) => ({ id: f.id, tareaId: f.tarea_id, autorId: f.autor_id, texto: f.texto, creado: f.creado_en, vistoPor: f.visto_por, vistoEn: f.visto_en }))
    .sort((a, b) => Date.parse(b.creado) - Date.parse(a.creado))
}
