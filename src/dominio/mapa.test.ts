import { describe, expect, it } from 'vitest'
import { CENTRO_CAMPUS, LARGO_REFERENCIA, validarReferencia, dentroDelCampus, desgloseLugar, distanciaKm, lugaresPorUrgencia, resumenLugar } from './mapa'
import type { Tarea } from './tareas'

const AHORA = new Date('2026-12-14T10:00:00').getTime()
const en = (min: number) => new Date(AHORA + min * 60000).toISOString()
function tarea(p: Partial<Tarea> = {}): Tarea {
  return {
    id: Math.random().toString(36), titulo: 'T', lugar: 'Casa Blanca', vence: en(120), pasos: [{ texto: 'a', hecho: false }],
    responsables: ['ana'], urgente: false, ejecutaPor: null, completadaPor: null, indicaciones: '', observaciones: '', ...p,
  }
}

describe('ubicar lugares (H-30.c, S-30)', () => {
  it('Casa Blanca y el Teatro Calderón de OpenStreetMap están dentro del campus', () => {
    expect(dentroDelCampus({ lat: -0.19677, lng: -78.43511 })).toBe(true)
    expect(dentroDelCampus({ lat: -0.19599, lng: -78.43607 })).toBe(true)
  })
  it('rechaza puntos a más de 1,5 km y valores que no son números', () => {
    expect(dentroDelCampus({ lat: -0.18, lng: -78.43592 })).toBe(false) // unos 1,9 km al norte
    expect(dentroDelCampus({ lat: Number.NaN, lng: -78.4 })).toBe(false)
    expect(dentroDelCampus({ lat: CENTRO_CAMPUS.lat + 360, lng: CENTRO_CAMPUS.lng })).toBe(false) // misma posición en Haversine, fuera de rango
    expect(dentroDelCampus({ lat: CENTRO_CAMPUS.lat, lng: CENTRO_CAMPUS.lng - 360 })).toBe(false)
  })
  it('la distancia de Haversine da 0 en el mismo punto y unos 111 m por milésima de grado', () => {
    expect(distanciaKm(CENTRO_CAMPUS, CENTRO_CAMPUS)).toBe(0)
    expect(distanciaKm(CENTRO_CAMPUS, { ...CENTRO_CAMPUS, lat: CENTRO_CAMPUS.lat + 0.001 })).toBeCloseTo(0.111, 2)
  })
})

describe('resumen de un lugar (H-29.b)', () => {
  it('sin tareas y con todo completado', () => {
    expect(resumenLugar([], AHORA).texto).toBe('Sin tareas')
    expect(resumenLugar([tarea({ completadaPor: 'ana' })], AHORA)).toMatchObject({ activas: 0, urgencia: 'completadas', texto: 'Todo completado' })
  })
  it('muestra lo más urgente: vencida antes que atrasada, por vencer, en ejecución y pendiente', () => {
    const ts = [
      tarea(), tarea({ ejecutaPor: 'ana', pasos: [{ texto: 'a', hecho: true }] }), tarea({ vence: en(30) }),
      tarea({ vence: en(-5), ejecutaPor: 'ana', pasos: [{ texto: 'a', hecho: true }] }), tarea({ vence: en(-5) }), tarea({ vence: en(-9) }),
    ]
    expect(resumenLugar(ts, AHORA)).toMatchObject({ activas: 6, urgencia: 'vencida', cuantasUrgentes: 2, texto: '2 vencidas' })
    expect(resumenLugar(ts.slice(0, 4), AHORA).texto).toBe('1 atrasada')
    expect(resumenLugar(ts.slice(0, 3), AHORA).texto).toBe('1 por vencer')
    expect(resumenLugar(ts.slice(0, 2), AHORA).texto).toBe('1 en ejecución')
    expect(resumenLugar(ts.slice(0, 1), AHORA).texto).toBe('1 pendiente')
  })
  it('las eliminadas no cuentan', () => {
    expect(resumenLugar([tarea({ eliminada: true })], AHORA).texto).toBe('Sin tareas')
  })
})

describe('mapa más claro (spec 12)', () => {
  it('H-42.a desglose con texto, del estado más urgente al menos urgente; ignora completadas y eliminadas', () => {
    const ts = [
      tarea(), tarea(), tarea({ vence: en(-5) }), tarea({ vence: en(-10) }),
      tarea({ completadaPor: 'ana' }), tarea({ eliminada: true, vence: en(-5) }), tarea({ responsables: [] }),
    ]
    expect(desgloseLugar(ts, AHORA).map((p) => p.texto)).toEqual(['2 vencidas', '2 pendientes', '1 sin asignar'])
    expect(desgloseLugar([], AHORA)).toEqual([])
  })
  it('H-41.b lugares del más urgente al menos urgente (R22)', () => {
    const por: Record<string, Tarea[]> = {
      'Salón Azul': [tarea({ vence: en(20) })],
      'Casa Blanca': [tarea({ vence: en(-5) })],
      'Patio': [],
      'Teatro': [tarea({ completadaPor: 'ana' })],
      'Biblioteca': [tarea(), tarea()],
      'Aula': [tarea()],
    }
    const orden = lugaresPorUrgencia(Object.keys(por), (l) => por[l], AHORA).map((x) => x.lugar)
    expect(orden).toEqual(['Casa Blanca', 'Salón Azul', 'Biblioteca', 'Aula', 'Teatro', 'Patio'])
  })
  it('a igual urgencia, primero el que tiene más tareas urgentes', () => {
    const por: Record<string, Tarea[]> = { A: [tarea({ vence: en(-5) })], B: [tarea({ vence: en(-5) }), tarea({ vence: en(-6) })] }
    expect(lugaresPorUrgencia(['A', 'B'], (l) => por[l], AHORA)[0].lugar).toBe('B')
  })
  it('R22: a igual urgencia, primero el lugar cuya tarea vence antes', () => {
    const por: Record<string, Tarea[]> = {
      A: [tarea({ vence: en(-5) }), tarea({ vence: en(-6) })],
      B: [tarea({ vence: en(-30) })],
      C: [tarea({ vence: en(50) })],
      D: [tarea({ vence: en(40) }), tarea({ vence: en(45) })],
    }
    expect(lugaresPorUrgencia(['A', 'B', 'C', 'D'], (l) => por[l], AHORA).map((x) => x.lugar)).toEqual(['B', 'A', 'D', 'C'])
    expect(resumenLugar(por.A, AHORA).primerVence).toBe(en(-6))
  })
})

describe('validarReferencia (H-52.b)', () => {
  it('recorta los espacios', () => {
    expect(validarReferencia('  Edificio H, junto a la pagoda  ')).toEqual({ ok: true, motivo: '', referencia: 'Edificio H, junto a la pagoda' })
  })
  it('vacía quita la referencia', () => {
    expect(validarReferencia('   ')).toEqual({ ok: true, motivo: '', referencia: '' })
  })
  it(`más de ${LARGO_REFERENCIA} caracteres es un error`, () => {
    const r = validarReferencia('a'.repeat(LARGO_REFERENCIA + 1))
    expect(r.ok).toBe(false)
    expect(r.motivo).toContain(String(LARGO_REFERENCIA))
    expect(validarReferencia('a'.repeat(LARGO_REFERENCIA)).ok).toBe(true)
  })
})
