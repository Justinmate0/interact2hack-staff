import { describe, expect, it } from 'vitest'
import { aReportes, aTareas, aUsuario, type FilasTodas } from './mapeo'

const base = (): FilasTodas => ({
  perfiles: [],
  lugares: [{ id: 'l1', nombre: 'Casa Blanca' }],
  tareas: [{ id: 't1', titulo: 'Armar', lugar_id: 'l1', vence: '2026-12-10T10:00:00Z', urgente: false, ejecuta_por: null,
    completada_por: null, indicaciones: '', observaciones: '', eliminada: false, en_edicion_por: null, en_edicion_desde: null }],
  pasos: [
    { id: 'p2', tarea_id: 't1', orden: 2, texto: 'Segundo', hecho: false, quitado: false },
    { id: 'p1', tarea_id: 't1', orden: 1, texto: 'Primero', hecho: true, quitado: false },
    { id: 'p0', tarea_id: 't1', orden: -1, texto: 'Viejo', hecho: false, quitado: true },
  ],
  responsables: [
    { tarea_id: 't1', usuario_id: 'u1', quitado: false },
    { tarea_id: 't1', usuario_id: 'u2', quitado: true },
  ],
})

describe('aTareas (R7, R16, R20)', () => {
  it('trae la prioridad y por defecto es normal (H-54.d)', () => {
    expect(aTareas(base(), Date.now())[0].prioridad).toBe('normal')
    const f = base(); f.tareas[0].prioridad = 'alta'
    expect(aTareas(f, Date.now())[0].prioridad).toBe('alta')
  })
  it('pone el nombre del lugar y ordena los pasos', () => {
    const [t] = aTareas(base(), Date.now())
    expect(t.lugar).toBe('Casa Blanca')
    expect(t.pasos.map((p) => p.texto)).toEqual(['Primero', 'Segundo'])
    expect(t.pasos[0].id).toBe('p1')
  })
  it('ignora pasos y responsables quitados', () => {
    const [t] = aTareas(base(), Date.now())
    expect(t.pasos).toHaveLength(2)
    expect(t.responsables).toEqual(['u1'])
  })
  it('R13: el candado de edición vence a los 10 minutos', () => {
    const f = base()
    const ahora = Date.parse('2026-12-10T10:00:00Z')
    f.tareas[0].en_edicion_por = 'a1'
    f.tareas[0].en_edicion_desde = new Date(ahora - 9 * 60000).toISOString()
    expect(aTareas(f, ahora)[0].enEdicionPor).toBe('a1')
    f.tareas[0].en_edicion_desde = new Date(ahora - 10 * 60000).toISOString()
    expect(aTareas(f, ahora)[0].enEdicionPor).toBeNull()
  })
})

describe('aUsuario (R1, R2, R5)', () => {
  it('convierte la fila y no deja contraseña', () => {
    const u = aUsuario({ id: 'u1', nombre: 'Ana', correo: 'a@b.ec', telefono: '0991111111', perfil: 'staff', master: false,
      activo: true, disponibilidad: null, entrega: 'persona' })
    expect(u.master).toBeUndefined()
    expect(u.disponibilidad).toBeUndefined()
    expect('contrasena' in u).toBe(false)
  })
})

describe('aReportes (R32)', () => {
  it('convierte las filas y deja los más nuevos primero', () => {
    const r = aReportes([
      { id: 'r1', tarea_id: 't1', autor_id: 'u1', texto: 'Falta un cable', creado_en: '2026-12-10T10:00:00Z', visto_por: null, visto_en: null },
      { id: 'r2', tarea_id: 't1', autor_id: 'u1', texto: 'Ya llegó', creado_en: '2026-12-10T11:00:00Z', visto_por: 'a1', visto_en: '2026-12-10T11:05:00Z' },
    ])
    expect(r.map((x) => x.id)).toEqual(['r2', 'r1'])
    expect(r[0]).toEqual({ id: 'r2', tareaId: 't1', autorId: 'u1', texto: 'Ya llegó', creado: '2026-12-10T11:00:00Z', vistoPor: 'a1', vistoEn: '2026-12-10T11:05:00Z' })
  })
})
