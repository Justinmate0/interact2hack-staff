import { describe, expect, it } from 'vitest'
import { agregarLugar, resolverLugar, validarIndicaciones } from './tareas'
import { buscarPorNombre, type Usuario } from './usuarios'

const LUGARES = ['Casa Blanca', 'Salón Azul', 'Patio del Da Vinci']

function usuario(id: string, nombre: string): Usuario {
  return { id, nombre, correo: `${id}@usfq.edu.ec`, telefono: '0991111111', perfil: 'staff', activo: true }
}

describe('lugar «Otro» (R8, N-14, S-26)', () => {
  it('H-21.b no acepta un nombre vacío', () => {
    expect(resolverLugar(LUGARES, '   ').ok).toBe(false)
  })
  it('H-21.c usa el lugar que ya existe, sin importar mayúsculas ni espacios de más', () => {
    const r = resolverLugar(LUGARES, '  casa   BLANCA ')
    expect(r).toMatchObject({ ok: true, lugar: 'Casa Blanca', nuevo: false })
  })
  it('H-21.d un nombre nuevo queda limpio y marcado como nuevo', () => {
    const r = resolverLugar(LUGARES, '  Entrada   principal ')
    expect(r).toMatchObject({ ok: true, lugar: 'Entrada principal', nuevo: true })
  })
  it('H-21.e rechaza más de 60 caracteres', () => {
    const r = resolverLugar(LUGARES, 'a'.repeat(61))
    expect(r.ok).toBe(false)
    expect(r.motivo).toMatch(/60/)
    expect(resolverLugar(LUGARES, 'a'.repeat(60)).ok).toBe(true)
  })
})

describe('buscador de responsables (R5, N-15)', () => {
  const gente = [usuario('1', 'Ana Torres'), usuario('2', 'Mía Salazar'), usuario('3', 'Luis Vega')]
  it('H-22.a sin texto devuelve a todos', () => {
    expect(buscarPorNombre(gente, '').map((u) => u.id)).toEqual(['1', '2', '3'])
    expect(buscarPorNombre(gente, '   ')).toHaveLength(3)
  })
  it('H-22.b ignora mayúsculas y tildes', () => {
    expect(buscarPorNombre(gente, 'mia').map((u) => u.id)).toEqual(['2'])
    expect(buscarPorNombre(gente, 'SALAZAR').map((u) => u.id)).toEqual(['2'])
  })
  it('H-22.b busca en cualquier parte del nombre', () => {
    expect(buscarPorNombre(gente, 'orr').map((u) => u.id)).toEqual(['1'])
  })
  it('H-22.d sin coincidencias devuelve una lista vacía', () => {
    expect(buscarPorNombre(gente, 'zzz')).toEqual([])
  })
})

describe('indicaciones adicionales (R7, N-16)', () => {
  it('H-23.b vacío es válido', () => {
    expect(validarIndicaciones('')).toEqual({ ok: true, motivo: '', texto: '' })
  })
  it('H-23.a recorta los espacios de los bordes', () => {
    expect(validarIndicaciones('  Llevar cinta  ').texto).toBe('Llevar cinta')
  })
  it('H-23.d rechaza más de 1000 caracteres', () => {
    expect(validarIndicaciones('a'.repeat(1000)).ok).toBe(true)
    const r = validarIndicaciones('a'.repeat(1001))
    expect(r.ok).toBe(false)
    expect(r.motivo).toMatch(/1000/)
  })
})

describe('límites (H-21.e, H-23.d)', () => {
  it('cuenta caracteres y no unidades internas: 60 emojis caben', () => {
    expect(resolverLugar(LUGARES, '😀'.repeat(60)).ok).toBe(true)
    expect(resolverLugar(LUGARES, '😀'.repeat(61)).ok).toBe(false)
  })
  it('agregar un lugar desde el Mapa también tiene tope de 60', () => {
    expect(agregarLugar(LUGARES, 'a'.repeat(61)).ok).toBe(false)
    expect(agregarLugar(LUGARES, 'Entrada principal').ok).toBe(true)
  })
})
