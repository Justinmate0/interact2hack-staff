import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { guardarCopia, leerCopia } from './cola'
import type { Datos } from './servicio'

// Copia local de una versión anterior (sin `reportes`) no debe romper la pantalla (spec 18).
describe('leerCopia', () => {
  const memoria = new Map<string, string>()
  beforeEach(() => {
    memoria.clear()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => memoria.get(k) ?? null,
      setItem: (k: string, v: string) => { memoria.set(k, v) },
      removeItem: (k: string) => { memoria.delete(k) },
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('completa `reportes` vacío si la copia es anterior a la spec 18', () => {
    memoria.set('i2h-datos-u1', JSON.stringify({ tareas: [], usuarios: [] }))
    expect(leerCopia('u1')?.reportes).toEqual([])
  })
  it('conserva los reportes de una copia nueva y rechaza una copia rota', () => {
    guardarCopia('u1', { tareas: [], usuarios: [], reportes: [{ id: 'r' }] } as unknown as Datos)
    expect(leerCopia('u1')?.reportes).toHaveLength(1)
    memoria.set('i2h-datos-u2', '{"tareas": 3}')
    expect(leerCopia('u2')).toBeNull()
  })
})
