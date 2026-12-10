import { describe, expect, it } from 'vitest'
import { agruparPorTiempo, buscarTareas, enlacesComoLlegar, grupoTiempo, marcaPrioridad, normalizar, prioridadAltaActiva } from './organizar'
import type { Tarea } from './tareas'

const AHORA = new Date('2026-12-14T10:00:00').getTime()
const en = (min: number) => new Date(AHORA + min * 60000).toISOString()
function tarea(p: Partial<Tarea> = {}): Tarea {
  return {
    id: Math.random().toString(36), titulo: 'T', lugar: 'Casa Blanca', vence: en(120), pasos: [{ texto: 'a', hecho: false }],
    responsables: ['ana'], urgente: false, ejecutaPor: null, completadaPor: null, indicaciones: '', observaciones: '', ...p,
  }
}
const nombres: Record<string, string> = { ana: 'Ana Pérez', luis: 'Luis' }
const nombreDe = (id: string) => nombres[id]

describe('normalizar (H-55.a)', () => {
  it('quita tildes, mayúsculas y espacios de más', () => {
    expect(normalizar('  Salón   AZUL ')).toBe('salon azul')
    expect(normalizar('Ñandú')).toBe('nandu')
  })
})

describe('buscarTareas (H-55.a)', () => {
  const lista = [
    tarea({ id: 'a', titulo: 'Probar el sonido', lugar: 'Teatro Calderón de la Barca', responsables: ['luis'] }),
    tarea({ id: 'b', titulo: 'Armar la mesa', lugar: 'Salón Azul', responsables: ['ana'] }),
  ]
  it('sin texto devuelve todo', () => { expect(buscarTareas(lista, '  ', nombreDe)).toHaveLength(2) })
  it('por título sin tildes ni mayúsculas', () => { expect(buscarTareas(lista, 'SONIDO', nombreDe).map((t) => t.id)).toEqual(['a']) })
  it('por lugar', () => { expect(buscarTareas(lista, 'salon', nombreDe).map((t) => t.id)).toEqual(['b']) })
  it('por responsable', () => { expect(buscarTareas(lista, 'perez', nombreDe).map((t) => t.id)).toEqual(['b']) })
  it('todas las palabras deben aparecer', () => {
    expect(buscarTareas(lista, 'mesa azul', nombreDe).map((t) => t.id)).toEqual(['b'])
    expect(buscarTareas(lista, 'mesa teatro', nombreDe)).toHaveLength(0)
  })
})

describe('grupoTiempo y agruparPorTiempo (H-56)', () => {
  it('vencidas, próxima hora, hoy y más adelante', () => {
    expect(grupoTiempo(tarea({ vence: en(-5) }), AHORA)).toBe('vencidas')
    expect(grupoTiempo(tarea({ vence: en(59) }), AHORA)).toBe('proximaHora')
    expect(grupoTiempo(tarea({ vence: en(60) }), AHORA)).toBe('hoy')
    expect(grupoTiempo(tarea({ vence: new Date('2026-12-14T23:59:00').toISOString() }), AHORA)).toBe('hoy')
    expect(grupoTiempo(tarea({ vence: new Date('2026-12-15T00:01:00').toISOString() }), AHORA)).toBe('masAdelante')
  })
  it('omite grupos vacíos y ordena por vencimiento', () => {
    const g = agruparPorTiempo([tarea({ id: 'x', vence: en(200) }), tarea({ id: 'y', vence: en(-10) }), tarea({ id: 'z', vence: en(90) })], AHORA)
    expect(g.map((x) => x.grupo)).toEqual(['vencidas', 'hoy'])
    expect(g[1].tareas.map((t) => t.id)).toEqual(['z', 'x'])
  })
})

describe('enlacesComoLlegar (H-57.a)', () => {
  it('arma los tres enlaces a pie', () => {
    const e = enlacesComoLlegar({ lat: -0.19677, lng: -78.43511 })
    expect(e.google).toBe('https://www.google.com/maps/dir/?api=1&destination=-0.19677%2C-78.43511&travelmode=walking')
    expect(e.apple).toBe('https://maps.apple.com/?daddr=-0.19677%2C-78.43511&dirflg=w')
    expect(e.waze).toBe('https://waze.com/ul?ll=-0.19677%2C-78.43511&navigate=yes')
  })
})

describe('marcaPrioridad (H-54.b)', () => {
  it('alta y baja llevan marca; normal no', () => {
    expect(marcaPrioridad(tarea({ prioridad: 'alta' }), AHORA)).toBe('alta')
    expect(marcaPrioridad(tarea({ prioridad: 'baja' }), AHORA)).toBe('baja')
    expect(marcaPrioridad(tarea({ prioridad: 'normal' }), AHORA)).toBeNull()
    expect(marcaPrioridad(tarea(), AHORA)).toBeNull()
  })
  it('una completada ya no la muestra', () => {
    expect(marcaPrioridad(tarea({ prioridad: 'alta', completadaPor: 'ana', pasos: [{ texto: 'a', hecho: true }] }), AHORA)).toBeNull()
  })
})

describe('prioridadAltaActiva (H-54.c, R22)', () => {
  it('deja las altas sin completar, vencidas primero y luego por vencimiento', () => {
    const lista = [
      tarea({ id: 'tarde', prioridad: 'alta', vence: en(300) }),
      tarea({ id: 'normal', vence: en(-30) }),
      tarea({ id: 'vencida', prioridad: 'alta', vence: en(-30) }),
      tarea({ id: 'pronto', prioridad: 'alta', vence: en(30) }),
      tarea({ id: 'hecha', prioridad: 'alta', completadaPor: 'ana', pasos: [{ texto: 'a', hecho: true }] }),
    ]
    expect(prioridadAltaActiva(lista, AHORA).map((t) => t.id)).toEqual(['vencida', 'pronto', 'tarde'])
  })
})

describe('grupoTiempo con atrasadas y completadas (H-56.a)', () => {
  it('una atrasada (vencida con pasos y quien la ejecuta) va en «Vencidas y atrasadas»', () => {
    expect(grupoTiempo(tarea({ vence: en(-10), ejecutaPor: 'ana', pasos: [{ texto: 'a', hecho: true }, { texto: 'b', hecho: false }] }), AHORA)).toBe('vencidas')
  })
  it('una completada que vence pronto no entra en «En la próxima hora»', () => {
    expect(grupoTiempo(tarea({ vence: en(20), completadaPor: 'ana', pasos: [{ texto: 'a', hecho: true }] }), AHORA)).toBe('hoy')
  })
})
