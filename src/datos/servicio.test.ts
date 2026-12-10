import { describe, expect, it, vi } from 'vitest'

vi.mock('./cliente', () => ({ supabase: {}, configurado: true }))
const { fallo, ErrorDeRed } = await import('./servicio')

describe('fallo separa reglas de fallas pasajeras (spec 17)', () => {
  it('el motivo de nuestras funciones es de regla', () => {
    const e = fallo({ code: 'P0001', message: 'Otra persona la está ejecutando.' })
    expect(e.deRegla).toBe(true)
    expect(e).not.toBeInstanceOf(ErrorDeRed)
    expect(e.message).toBe('Otra persona la está ejecutando.')
  })
  it('sin red, servidor caído o sin código se reintenta', () => {
    for (const x of [
      { message: 'TypeError: Failed to fetch' },
      { code: 'PGRST002', message: 'Could not query the database for the schema cache' },
      { code: '57014', message: 'canceling statement due to statement timeout' },
      { code: '40001', message: 'could not serialize access' },
      { code: '08006', message: 'connection failure' },
      { message: '<html>502 Bad Gateway</html>' },
    ]) expect(fallo(x)).toBeInstanceOf(ErrorDeRed)
  })
  it('sin sesión (la función no se deja ejecutar como anónimo) se reintenta', () => {
    expect(fallo({ code: '42501', message: 'permission denied for function marcar_paso' })).toBeInstanceOf(ErrorDeRed)
  })
  it('un error de la base con código que no es pasajero no es de regla ni de red', () => {
    const e = fallo({ code: '23505', message: 'duplicate key value' })
    expect(e).not.toBeInstanceOf(ErrorDeRed)
    expect(e.deRegla).toBe(false)
  })
})
