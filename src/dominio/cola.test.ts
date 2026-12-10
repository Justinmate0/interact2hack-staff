import { describe, expect, it } from 'vitest'
import { agregarACola, aplicarCola, contarPorTarea, type Cambio } from './cola'
import type { Tarea } from './tareas'

function tarea(p: Partial<Tarea> = {}): Tarea {
  return {
    id: 't1', titulo: 'T', lugar: 'Casa Blanca', vence: '2026-12-14T12:00:00.000Z',
    pasos: [{ id: 'p1', texto: 'a', hecho: false }, { id: 'p2', texto: 'b', hecho: false }],
    responsables: ['ana'], urgente: false, ejecutaPor: null, completadaPor: null, indicaciones: '', observaciones: '', ...p,
  }
}
const paso = (pasoId: string, hecho: boolean, tareaId = 't1'): Cambio => ({ tipo: 'paso', id: `${pasoId}-${hecho}`, tareaId, pasoId, hecho, cuando: 1 })
const obs = (texto: string, tareaId = 't1'): Cambio => ({ tipo: 'observaciones', id: texto, tareaId, texto, cuando: 1 })

describe('agregarACola (H-58.b)', () => {
  it('deja un solo cambio por paso: el último gana y va al final', () => {
    let c: Cambio[] = []
    c = agregarACola(c, paso('p1', true))
    c = agregarACola(c, paso('p2', true))
    c = agregarACola(c, paso('p1', false))
    expect(c.map((x) => x.tipo === 'paso' && `${x.pasoId}:${x.hecho}`)).toEqual(['p2:true', 'p1:false'])
  })
  it('deja unas solas observaciones por tarea', () => {
    let c: Cambio[] = []
    c = agregarACola(c, obs('hola'))
    c = agregarACola(c, obs('hola, listo'))
    c = agregarACola(c, obs('otra', 't2'))
    expect(c.map((x) => x.tipo === 'observaciones' && x.texto)).toEqual(['hola, listo', 'otra'])
  })
})

describe('aplicarCola (H-58.a)', () => {
  it('pone los cambios pendientes encima de lo que llegó del servidor y toma la tarea', () => {
    const [t] = aplicarCola([tarea()], [paso('p1', true), obs('ya está')], 'ana')
    expect(t.pasos.map((p) => p.hecho)).toEqual([true, false])
    expect(t.ejecutaPor).toBe('ana')
    expect(t.observaciones).toBe('ya está')
  })
  it('desmarcar el único paso la suelta', () => {
    const base = tarea({ ejecutaPor: 'ana', pasos: [{ id: 'p1', texto: 'a', hecho: true }, { id: 'p2', texto: 'b', hecho: false }] })
    const [t] = aplicarCola([base], [paso('p1', false)], 'ana')
    expect(t.pasos[0].hecho).toBe(false)
    expect(t.ejecutaPor).toBeNull()
  })
  it('si el servidor ya tiene el cambio, no lo alterna', () => {
    const base = tarea({ ejecutaPor: 'ana', pasos: [{ id: 'p1', texto: 'a', hecho: true }, { id: 'p2', texto: 'b', hecho: false }] })
    const [t] = aplicarCola([base], [paso('p1', true)], 'ana')
    expect(t.pasos[0].hecho).toBe(true)
  })
  it('no toca otras tareas ni pasos que ya no existen', () => {
    const otra = tarea({ id: 't2' })
    const r = aplicarCola([tarea(), otra], [paso('p9', true), paso('p1', true, 'nada')], 'ana')
    expect(r[0]).toEqual(tarea())
    expect(r[1]).toBe(otra)
  })
  it('una completada en el servidor no cambia', () => {
    const base = tarea({ completadaPor: 'luis', pasos: [{ id: 'p1', texto: 'a', hecho: true }, { id: 'p2', texto: 'b', hecho: true }] })
    const [t] = aplicarCola([base], [paso('p1', false)], 'ana')
    expect(t.pasos[0].hecho).toBe(true)
  })
})

describe('contarPorTarea (H-58.c)', () => {
  it('cuenta los cambios pendientes de cada tarea', () => {
    expect(contarPorTarea([paso('p1', true), obs('x'), paso('p3', true, 't2')])).toEqual({ t1: 2, t2: 1 })
  })
})
