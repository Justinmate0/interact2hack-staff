// Spec 18 (R32, S-35): el staff avisa de un problema en una tarea y un administrador lo marca como visto. Funciones puras.

export interface Reporte {
  id: string
  tareaId: string
  autorId: string
  texto: string
  creado: string // ISO
  vistoPor: string | null
  vistoEn: string | null
}

export const LARGO_REPORTE = 300 // H-60.a
export const MAX_SIN_VER = 5 // H-60.d

// Largo igual al de `char_length` de Postgres: cuenta caracteres, no unidades UTF-16 (un emoji es uno).
export function largoReporte(texto: string): number {
  return [...texto.trim().replace(/\s+/g, ' ')].length
}

// H-60.a y H-60.b: texto limpio, de 1 a 300 caracteres.
export function validarReporte(texto: string): { ok: true; texto: string } | { ok: false; motivo: string } {
  const limpio = texto.trim().replace(/\s+/g, ' ')
  if (!limpio) return { ok: false, motivo: 'Escribe qué pasó.' }
  if (largoReporte(limpio) > LARGO_REPORTE) return { ok: false, motivo: `Máximo ${LARGO_REPORTE} caracteres.` }
  return { ok: true, texto: limpio }
}

// H-61.a: avisos que ningún administrador ha visto, de una tarea o de todas.
export const sinVer = (reportes: Reporte[], tareaId?: string): Reporte[] =>
  reportes.filter((r) => !r.vistoPor && (tareaId === undefined || r.tareaId === tareaId))

// H-60.c y H-61.b: los de una tarea, del más nuevo al más viejo.
export const reportesDe = (reportes: Reporte[], tareaId: string): Reporte[] =>
  reportes.filter((r) => r.tareaId === tareaId).sort((a, b) => Date.parse(b.creado) - Date.parse(a.creado))

// H-60.d: hasta 5 sin ver por tarea y persona.
export function puedeReportarMas(reportes: Reporte[], tareaId: string, autorId: string): { ok: true } | { ok: false; motivo: string } {
  const abiertos = sinVer(reportes, tareaId).filter((r) => r.autorId === autorId).length
  return abiertos >= MAX_SIN_VER
    ? { ok: false, motivo: 'Ya avisaste varias veces. Espera a que un administrador lo vea.' }
    : { ok: true }
}
