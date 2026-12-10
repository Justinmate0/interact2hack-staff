import { describe, expect, it } from 'vitest'
import {
  esAtrasada, grupoDe, indicacionesConAclaracion, puedeDesmarcar, puedeFinalizarComo, puedeMarcar, puedeReabrir, reabrir, textoRestante, type Tarea,
} from './tareas'

const AHORA = new Date('2026-12-14T10:00:00').getTime()
const en = (min: number) => new Date(AHORA + min * 60000).toISOString()

function tarea(p: Partial<Tarea> = {}): Tarea {
  return {
    id: 't', titulo: 'Tarea', lugar: 'Casa Blanca', vence: en(60),
    pasos: [{ texto: 'a', hecho: false }, { texto: 'b', hecho: false }],
    responsables: ['ana'], urgente: false, ejecutaPor: null, completadaPor: null, indicaciones: '', observaciones: '', ...p,
  }
}
const empezadaYVencida = () => tarea({ vence: en(-10), ejecutaPor: 'ana', pasos: [{ texto: 'a', hecho: true }, { texto: 'b', hecho: false }] })

describe('atrasadas (R9, R20, N-17, S-27)', () => {
  it('H-24.a una vencida que ya se había empezado es atrasada', () => {
    expect(esAtrasada(empezadaYVencida(), AHORA)).toBe(true)
  })
  it('H-24.b una vencida que nadie empezó no es atrasada', () => {
    expect(esAtrasada(tarea({ vence: en(-10) }), AHORA)).toBe(false)
  })
  it('una tarea que no ha vencido no es atrasada aunque esté en ejecución', () => {
    expect(esAtrasada(tarea({ ejecutaPor: 'ana', pasos: [{ texto: 'a', hecho: true }] }), AHORA)).toBe(false)
  })
  it('H-24.a quien la empezó puede seguir marcando pasos', () => {
    const t = empezadaYVencida()
    expect(puedeMarcar(t, [t], 'ana', AHORA).ok).toBe(true)
  })
  it('H-24.c otra persona la ve en solo lectura', () => {
    const t = empezadaYVencida()
    const p = puedeMarcar(t, [t], 'luis', AHORA)
    expect(p.ok).toBe(false)
    expect(p.motivo).toMatch(/atrasada/i)
  })
  it('H-24.b una vencida sin empezar sigue bloqueada', () => {
    const t = tarea({ vence: en(-10) })
    expect(puedeMarcar(t, [t], 'ana', AHORA).motivo).toMatch(/venció/)
  })
  it('H-24.e va en el grupo «Atrasadas», no en «Vencidas»', () => {
    expect(grupoDe(empezadaYVencida(), AHORA)).toBe('atrasadas')
    expect(grupoDe(tarea({ vence: en(-10) }), AHORA)).toBe('vencidas')
  })
  it('H-24.h una atrasada no impide empezar otra tarea (no cuenta para R11)', () => {
    const atrasada = empezadaYVencida()
    const otra = tarea({ id: 'otra' })
    expect(puedeMarcar(otra, [atrasada, otra], 'ana', AHORA).ok).toBe(true)
  })
  it('el contador dice que se puede terminar', () => {
    expect(textoRestante(empezadaYVencida(), AHORA)).toMatch(/Atrasada/)
    expect(textoRestante(tarea({ vence: en(-10) }), AHORA)).toBe('Venció')
  })
})

describe('reabrir una completada (R30, N-18, S-28)', () => {
  const completada = () => tarea({
    vence: en(-60), ejecutaPor: 'ana', completadaPor: 'ana', observaciones: 'Faltó cinta',
    pasos: [{ texto: 'a', hecho: true }, { texto: 'b', hecho: true }], indicaciones: 'Usar la mesa 2',
  })
  it('H-25.g solo se reabre una completada', () => {
    expect(puedeReabrir(tarea()).ok).toBe(false)
    expect(puedeReabrir(completada()).ok).toBe(true)
  })
  it('H-25.b pide una fecha futura', () => {
    const r = reabrir(completada(), en(-5), '', AHORA)
    expect(r.ok).toBe(false)
    expect(r.motivo).toMatch(/futura/)
  })
  it('H-25.c vuelve a pendiente con los mismos responsables y los pasos desmarcados', () => {
    const r = reabrir(completada(), en(120), '', AHORA)
    expect(r.ok).toBe(true)
    expect(r.tarea.completadaPor).toBeNull()
    expect(r.tarea.ejecutaPor).toBeNull()
    expect(r.tarea.pasos.every((p) => !p.hecho)).toBe(true)
    expect(r.tarea.responsables).toEqual(['ana'])
    expect(r.tarea.vence).toBe(en(120))
  })
  it('H-25.d la aclaración se agrega a las indicaciones y se conservan las observaciones', () => {
    const r = reabrir(completada(), en(120), '  Revisar que esté pegado  ', AHORA)
    expect(r.tarea.indicaciones).toBe('Usar la mesa 2\n\nAclaración: Revisar que esté pegado')
    expect(r.tarea.observaciones).toBe('Faltó cinta')
    expect(reabrir(tarea({ ...completada(), indicaciones: '' }), en(120), 'Otra vez', AHORA).tarea.indicaciones).toBe('Aclaración: Otra vez')
  })
  it('H-25.e cuenta cuántas veces se reabrió', () => {
    const una = reabrir(completada(), en(120), '', AHORA).tarea
    expect(una.reabiertaVeces).toBe(1)
  })
  it('rechaza si las indicaciones pasarían de 1000 caracteres', () => {
    expect(reabrir(completada(), en(120), 'a'.repeat(1000), AHORA).ok).toBe(false)
  })
})

describe('correcciones de la revisión adversarial (spec 07)', () => {
  it('en una atrasada no se desmarca el último paso marcado, pero sí uno de varios', () => {
    const una = empezadaYVencida()
    expect(puedeDesmarcar(una, 0, AHORA)).toBe(false)
    expect(puedeDesmarcar(una, 1, AHORA)).toBe(true) // marcar uno sin marcar siempre se puede
    const dos = tarea({ vence: en(-10), ejecutaPor: 'ana', pasos: [{ texto: 'a', hecho: true }, { texto: 'b', hecho: true }] })
    expect(puedeDesmarcar(dos, 0, AHORA)).toBe(true)
    const viva = tarea({ ejecutaPor: 'ana', pasos: [{ texto: 'a', hecho: true }] })
    expect(puedeDesmarcar(viva, 0, AHORA)).toBe(true) // antes de vencer sí se puede volver a pendiente
  })
  it('no se marca una atrasada mientras un administrador le cambia la fecha (S-22)', () => {
    const t = { ...empezadaYVencida(), enEdicionPor: 'admin' }
    expect(puedeMarcar(t, [t], 'ana', AHORA).motivo).toMatch(/cambiando la fecha/)
  })
  it('se finaliza una atrasada completa aunque la persona ya tenga otra en ejecución', () => {
    const a = tarea({ id: 'a', vence: en(-10), ejecutaPor: 'ana', pasos: [{ texto: 'a', hecho: true }] })
    const b = tarea({ id: 'b', ejecutaPor: 'ana', pasos: [{ texto: 'x', hecho: true }, { texto: 'y', hecho: false }] })
    expect(puedeMarcar(a, [a, b], 'ana', AHORA).ok).toBe(false) // R11 sigue para marcar
    expect(puedeFinalizarComo(a, 'ana', AHORA).ok).toBe(true)
    expect(puedeFinalizarComo(a, 'luis', AHORA).ok).toBe(false)
  })
  it('el último minuto antes de vencer no dice «Venció»', () => {
    expect(textoRestante(tarea({ vence: new Date(AHORA + 30000).toISOString() }), AHORA)).toBe('Falta menos de 1 min')
  })
  it('la aclaración se recorta igual que en la base de datos (solo espacios, tabuladores y saltos)', () => {
    expect(indicacionesConAclaracion('', '\n\n')).toBe('')
    expect(indicacionesConAclaracion('', '  ok \n')).toBe('Aclaración: ok')
    expect(indicacionesConAclaracion('', '\u00a0')).toBe('Aclaración: \u00a0')
  })
  it('al reabrir salen los responsables desactivados y queda quién la había completado', () => {
    const t = tarea({ responsables: ['ana', 'luis'], completadaPor: 'ana', pasos: [{ texto: 'a', hecho: true }] })
    const r = reabrir(t, en(120), '', AHORA, (id) => id !== 'ana')
    expect(r.tarea.responsables).toEqual(['luis'])
    expect(r.tarea.completadaAntesPor).toBe('ana')
  })
})
