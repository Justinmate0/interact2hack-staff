import { describe, expect, it } from 'vitest'
import { LARGO_REPORTE, MAX_SIN_VER, largoReporte, puedeReportarMas, reportesDe, sinVer, validarReporte, type Reporte } from './reportes'

const r = (p: Partial<Reporte> = {}): Reporte => ({
  id: Math.random().toString(36), tareaId: 't1', autorId: 'ana', texto: 'Falta un cable', creado: '2026-12-14T10:00:00.000Z', vistoPor: null, vistoEn: null, ...p,
})

describe('validarReporte (H-60.a, H-60.b)', () => {
  it('limpia espacios de más', () => {
    expect(validarReporte('  Falta   un cable  ')).toEqual({ ok: true, texto: 'Falta un cable' })
  })
  it('vacío o solo espacios no se envía', () => {
    expect(validarReporte('')).toMatchObject({ ok: false })
    expect(validarReporte('   \n ')).toMatchObject({ ok: false, motivo: 'Escribe qué pasó.' })
  })
  it('acepta 300 caracteres y rechaza 301', () => {
    expect(validarReporte('a'.repeat(LARGO_REPORTE)).ok).toBe(true)
    const largo = validarReporte('a'.repeat(LARGO_REPORTE + 1))
    expect(largo).toMatchObject({ ok: false })
    expect(largo.ok === false && largo.motivo).toMatch(/300/)
  })
})

describe('sinVer y reportesDe (H-61)', () => {
  const lista = [r({ id: 'a' }), r({ id: 'b', vistoPor: 'admin', vistoEn: '2026-12-14T11:00:00.000Z' }), r({ id: 'c', tareaId: 't2' })]
  it('cuenta solo los que ningún administrador ha visto', () => {
    expect(sinVer(lista).map((x) => x.id)).toEqual(['a', 'c'])
    expect(sinVer(lista, 't1').map((x) => x.id)).toEqual(['a'])
  })
  it('reportesDe deja los de la tarea, del más nuevo al más viejo', () => {
    const l = [r({ id: 'x', creado: '2026-12-14T09:00:00.000Z' }), r({ id: 'y', creado: '2026-12-14T12:00:00.000Z' }), r({ id: 'z', tareaId: 't2' })]
    expect(reportesDe(l, 't1').map((x) => x.id)).toEqual(['y', 'x'])
  })
})

describe('puedeReportarMas (H-60.d)', () => {
  it('hasta 5 sin ver por tarea y persona', () => {
    const cinco = Array.from({ length: MAX_SIN_VER }, () => r())
    expect(puedeReportarMas(cinco.slice(0, MAX_SIN_VER - 1), 't1', 'ana').ok).toBe(true)
    const p = puedeReportarMas(cinco, 't1', 'ana')
    expect(p.ok).toBe(false)
    expect(p.ok === false && p.motivo).toMatch(/administrador/)
  })
  it('los vistos y los de otra persona u otra tarea no cuentan', () => {
    const lista = [...Array.from({ length: MAX_SIN_VER }, () => r({ vistoPor: 'admin', vistoEn: '2026-12-14T11:00:00.000Z' })), r({ autorId: 'luis' }), r({ tareaId: 't2' })]
    expect(puedeReportarMas(lista, 't1', 'ana').ok).toBe(true)
  })
})

describe('largoReporte (R32)', () => {
  it('cuenta caracteres como Postgres: un emoji vale uno', () => {
    expect(largoReporte('  a  b ')).toBe(3)
    expect(largoReporte('🔌'.repeat(300))).toBe(300)
    expect(validarReporte('🔌'.repeat(300)).ok).toBe(true)
    expect(validarReporte('🔌'.repeat(301)).ok).toBe(false)
  })
})
