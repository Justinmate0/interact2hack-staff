import { describe, expect, it } from 'vitest'
import {
  estadoDe,
  esPorVencer,
  finalizar,
  grupoDe,
  gruposTablero,
  marcarPaso,
  puedeFinalizar,
  puedeMarcar,
  choqueDeHora,
  textoRestante,
  type Tarea,
} from './tareas'

const AHORA = new Date('2026-12-02T10:00:00').getTime()
const en = (min: number) => new Date(AHORA + min * 60000).toISOString()

function tarea(p: Partial<Tarea> = {}): Tarea {
  return {
    id: 't',
    titulo: 'Tarea',
    lugar: 'Casa Blanca',
    vence: en(180),
    pasos: [
      { texto: 'a', hecho: false },
      { texto: 'b', hecho: false },
    ],
    responsables: ['u1'],
    urgente: false,
    ejecutaPor: null,
    completadaPor: null,
    indicaciones: '',
    observaciones: '',
    ...p,
  }
}

describe('estados (R9, R10)', () => {
  it('sin responsables es no asignado', () => {
    expect(estadoDe(tarea({ responsables: [] }), AHORA)).toBe('noAsignado')
  })
  it('con responsables y sin empezar es pendiente', () => {
    expect(estadoDe(tarea(), AHORA)).toBe('pendiente')
  })
  it('una urgente abierta es pendiente, no no asignada', () => {
    expect(estadoDe(tarea({ responsables: [], urgente: true }), AHORA)).toBe('pendiente')
  })
  it('el primer paso la pone en ejecución', () => {
    const t = marcarPaso(tarea(), 0, 'u1')
    expect(estadoDe(t, AHORA)).toBe('enEjecucion')
    expect(t.ejecutaPor).toBe('u1')
  })
  it('pasada la hora límite es vencida', () => {
    expect(estadoDe(tarea({ vence: en(-1) }), AHORA)).toBe('vencida')
  })
  it('completada gana sobre todo', () => {
    expect(estadoDe(tarea({ completadaPor: 'u1', vence: en(-10) }), AHORA)).toBe('completada')
  })
})

describe('por vencer (R19)', () => {
  it('menos de 1 hora', () => expect(esPorVencer(tarea({ vence: en(59) }), AHORA)).toBe(true))
  it('1 hora o más no', () => expect(esPorVencer(tarea({ vence: en(60) }), AHORA)).toBe(false))
  it('una vencida no cuenta', () => expect(esPorVencer(tarea({ vence: en(-5) }), AHORA)).toBe(false))
})

describe('tablero (R22)', () => {
  it('una sin asignar a 30 min va en próximas a vencer', () => {
    expect(grupoDe(tarea({ responsables: [], vence: en(30) }), AHORA)).toBe('porVencer')
  })
  it('ordena por hora límite dentro del grupo', () => {
    const g = gruposTablero(
      [tarea({ id: 'b', vence: en(300) }), tarea({ id: 'a', vence: en(200) })],
      AHORA,
    )
    expect(g.pendientes.map((t) => t.id)).toEqual(['a', 'b'])
  })
})

describe('ejecución (R11, R14, R16)', () => {
  it('solo una tarea en ejecución por estudiante', () => {
    const a = marcarPaso(tarea({ id: 'a', titulo: 'A' }), 0, 'u1')
    const b = tarea({ id: 'b', titulo: 'B' })
    const permiso = puedeMarcar(b, [a, b], 'u1', AHORA)
    expect(permiso.ok).toBe(false)
    expect(permiso.motivo).toContain('A')
  })
  it('otro responsable no puede marcar si ya la ejecutan', () => {
    const t = marcarPaso(tarea({ responsables: ['u1', 'u2'] }), 0, 'u1')
    expect(puedeMarcar(t, [t], 'u2', AHORA).ok).toBe(false)
  })
  it('una vencida no se puede marcar', () => {
    expect(puedeMarcar(tarea({ vence: en(-1) }), [], 'u1', AHORA).ok).toBe(false)
  })
  it('no deja finalizar con pasos sin marcar', () => {
    const t = marcarPaso(tarea(), 0, 'u1')
    expect(puedeFinalizar(t)).toBe(false)
    expect(finalizar(t, 'u1').completadaPor).toBeNull()
  })
  it('finaliza con todos los pasos y guarda quién', () => {
    let t = marcarPaso(tarea(), 0, 'u1')
    t = marcarPaso(t, 1, 'u1')
    expect(finalizar(t, 'u1').completadaPor).toBe('u1')
  })
})

describe('avisos', () => {
  it('R29: detecta otra tarea a la misma hora', () => {
    const otra = tarea({ id: 'x', vence: en(120) })
    expect(choqueDeHora([otra], 'u1', en(120), AHORA)?.id).toBe('x')
    expect(choqueDeHora([otra], 'u1', en(121), AHORA)).toBeUndefined()
    expect(choqueDeHora([tarea({ id: 'y', vence: new Date(AHORA + 120 * 60000 + 44000).toISOString() })], 'u1', en(120), AHORA)?.id).toBe('y')
  })
  it('R21: contador de tiempo', () => {
    expect(textoRestante(tarea({ vence: en(45) }), AHORA)).toBe('Faltan 45 min')
    expect(textoRestante(tarea({ vence: en(125) }), AHORA)).toBe('Faltan 2 h 5 min')
    expect(textoRestante(tarea({ vence: en(-1) }), AHORA)).toBe('Venció')
  })
})
