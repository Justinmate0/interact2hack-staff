import { describe, expect, it } from 'vitest'
import { CENTRO_CAMPUS, dentroDelCampus, distanciaKm, resumenLugar } from './mapa'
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
