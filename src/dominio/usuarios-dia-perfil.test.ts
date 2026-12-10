import { describe, expect, it } from 'vitest'
import { disponiblesEnDia, proximosDias, validarArchivoFoto, validarNombre, validarUsuario, type Rango, type Usuario } from './usuarios'

const semana = (r: Rango | null, dias: number[]): (Rango | null)[] => Array.from({ length: 7 }, (_, i) => (dias.includes(i) ? r : null))
function u(p: Partial<Usuario>): Usuario {
  return { id: 'x', nombre: 'X', correo: 'x@usfq.edu.ec', telefono: '0999999999', perfil: 'staff', activo: true, ...p }
}
const LUNES = new Date('2026-12-14T09:00:00') // lunes

describe('disponibles por día (R31, N-20, S-29)', () => {
  it('H-27.b salen solo los activos con rango ese día, ordenados por hora de inicio', () => {
    const lista = disponiblesEnDia([
      u({ id: 'tarde', nombre: 'Tarde', disponibilidad: semana({ desde: '14:00', hasta: '20:00' }, [1]) }),
      u({ id: 'manana', nombre: 'Mañana', disponibilidad: semana({ desde: '08:00', hasta: '12:00' }, [1]) }),
      u({ id: 'martes', nombre: 'Martes', disponibilidad: semana({ desde: '08:00', hasta: '12:00' }, [2]) }),
      u({ id: 'inactivo', nombre: 'Inactivo', activo: false }),
      u({ id: 'admin', nombre: 'Admin', perfil: 'admin' }),
    ], LUNES)
    expect(lista.map((d) => d.usuario.id)).toEqual(['manana', 'tarde'])
    expect(lista[0].rango).toBe('08:00 a 12:00')
  })
  it('H-27.b sin horario definido sale primero como «Todo el día»', () => {
    const lista = disponiblesEnDia([u({ id: 'a', nombre: 'Ana', disponibilidad: semana({ desde: '07:00', hasta: '09:00' }, [1]) }), u({ id: 's', nombre: 'Siempre' })], LUNES)
    expect(lista.map((d) => [d.usuario.id, d.rango])).toEqual([['s', 'Todo el día'], ['a', '07:00 a 09:00']])
  })
  it('H-27.c nadie disponible da una lista vacía', () => {
    expect(disponiblesEnDia([u({ disponibilidad: semana(null, []) })], LUNES)).toEqual([])
  })
  it('H-27.a hoy y los 6 días siguientes, a medianoche', () => {
    const dias = proximosDias(LUNES.getTime())
    expect(dias).toHaveLength(7)
    expect(dias[0].getDay()).toBe(1)
    expect(dias[6].getDay()).toBe(0)
    expect(dias[0].getHours()).toBe(0)
  })
})

describe('nombre propio (R2, N-21)', () => {
  it('H-28.a rechaza vacío y más de 80 caracteres', () => {
    expect(validarNombre('   ')).toMatch(/Escribe/)
    expect(validarNombre('a'.repeat(81))).toMatch(/80/)
    expect(validarNombre('  Ana Torres  ')).toBe('')
    expect(validarNombre('\u00a0')).toMatch(/Escribe/)
    expect(validarNombre('\u200b')).toMatch(/Escribe/)
    expect(validarNombre('Ana\u202eTorres')).toMatch(/caracteres/)
    expect(validarNombre('Ana\nTorres')).toMatch(/caracteres/)
    expect(validarNombre('José Ñúñez')).toBe('')
  })
})

describe('foto de perfil (N-21)', () => {
  it('H-28.c rechaza lo que no es imagen y lo que pasa de 8 MB', () => {
    expect(validarArchivoFoto('application/pdf', 1000)).toMatch(/imagen/)
    expect(validarArchivoFoto('image/jpeg', 9 * 1024 * 1024)).toMatch(/8 MB/)
    expect(validarArchivoFoto('image/png', 500000)).toBe('')
  })
})

describe('desactivar usuarios (N-19)', () => {
  it('H-26 el correo de un desactivado no se reutiliza: se pide reactivarlo', () => {
    const e = validarUsuario({ nombre: 'Luis', correo: 'X@usfq.edu.ec', telefono: '0999999999' }, [u({ activo: false })])
    expect(e.correo).toMatch(/desactivado/)
  })
  it('el nombre de un usuario nuevo tiene como máximo 80 caracteres', () => {
    expect(validarUsuario({ nombre: 'a'.repeat(81), correo: 'n@usfq.edu.ec', telefono: '0999999999' }, []).nombre).toMatch(/80/)
  })
})
