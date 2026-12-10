import { describe, expect, it } from 'vitest'
import {
  autenticar, cambiarContrasenaPropia, disponiblesPara, estaDisponible, generarContrasena,
  puedeDesactivarUsuario, quitarDeTareas, resumenDisponibilidad, validarContrasena, validarUsuario,
  disponibilidadCompleta, type Usuario,
} from './usuarios'
import {
  agregarLugar, aplicarEdicion, choqueDeHora, eliminarTarea, estadoDe, gruposTablero, marcarPaso,
  puedeEditar, puedeEliminar, tareasVisiblesAlStaff, type Tarea,
} from './tareas'

// 2 de diciembre de 2026 es miércoles (getDay() = 3).
const AHORA = new Date('2026-12-02T10:00:00').getTime()
const en = (min: number) => new Date(AHORA + min * 60000).toISOString()

function usuario(p: Partial<Usuario> = {}): Usuario {
  return { id: 'u1', nombre: 'Ana Torres', correo: 'ana@usfq.edu.ec', telefono: '0991111111', perfil: 'staff', contrasena: 'clave1234', activo: true, ...p }
}
function tarea(p: Partial<Tarea> = {}): Tarea {
  return {
    id: 't', titulo: 'Tarea', lugar: 'Casa Blanca', vence: en(180),
    pasos: [{ texto: 'a', hecho: false }, { texto: 'b', hecho: false }],
    responsables: ['u1'], urgente: false, ejecutaPor: null, completadaPor: null, indicaciones: '', observaciones: '', ...p,
  }
}

describe('acceso (PRD §2, R4)', () => {
  it('entra con correo y contraseña, sin importar mayúsculas en el correo', () => {
    expect(autenticar([usuario()], 'ANA@usfq.edu.ec ', 'clave1234')?.id).toBe('u1')
  })
  it('no entra con contraseña equivocada ni si el usuario fue desactivado', () => {
    expect(autenticar([usuario()], 'ana@usfq.edu.ec', 'otra')).toBeNull()
    expect(autenticar([usuario({ activo: false })], 'ana@usfq.edu.ec', 'clave1234')).toBeNull()
  })
  it('cambiar la propia contraseña pide la actual y 8 caracteres', () => {
    const u = usuario()
    expect(cambiarContrasenaPropia(u, 'mal', 'nuevaclave', 'nuevaclave').ok).toBe(false)
    expect(cambiarContrasenaPropia(u, 'clave1234', 'corta', 'corta').motivo).toContain('8')
    expect(cambiarContrasenaPropia(u, 'clave1234', 'nuevaclave', 'otraclave').motivo).toContain('coinciden')
    expect(cambiarContrasenaPropia(u, 'clave1234', 'nuevaclave', 'nuevaclave').usuario.contrasena).toBe('nuevaclave')
  })
  it('la contraseña generada cumple el mínimo', () => {
    expect(validarContrasena(generarContrasena())).toBe('')
  })
})

describe('usuarios (R2, R3, S-24)', () => {
  it('pide nombre, correo válido y celular de 10 dígitos', () => {
    const e = validarUsuario({ nombre: ' ', correo: 'malo', telefono: '123' }, [])
    expect(Object.keys(e).sort()).toEqual(['correo', 'nombre', 'telefono'])
  })
  it('no repite correo, salvo el del mismo usuario al editar', () => {
    const lista = [usuario()]
    expect(validarUsuario({ nombre: 'X', correo: 'ana@usfq.edu.ec', telefono: '0990000000' }, lista).correo).toBeTruthy()
    expect(validarUsuario({ nombre: 'X', correo: 'ana@usfq.edu.ec', telefono: '0990000000' }, lista, 'u1').correo).toBeUndefined()
  })
  it('nadie desactiva al master ni se desactiva a sí mismo', () => {
    expect(puedeDesactivarUsuario(usuario({ id: 'm', master: true, perfil: 'admin' }), 'a').ok).toBe(false)
    expect(puedeDesactivarUsuario(usuario({ id: 'a', perfil: 'admin' }), 'a').ok).toBe(false)
    expect(puedeDesactivarUsuario(usuario(), 'a').ok).toBe(true)
  })
  it('al desactivar: conserva completadas y deja sin asignar si era el único', () => {
    const hecha = tarea({ id: 'h', completadaPor: 'u1' })
    const sola = tarea({ id: 's' })
    const compartida = tarea({ id: 'c', responsables: ['u1', 'u2'] })
    const [h, s, c] = quitarDeTareas([hecha, sola, compartida], 'u1', AHORA)
    expect(h.responsables).toEqual(['u1'])
    expect(estadoDe(s, AHORA)).toBe('noAsignado')
    expect(c.responsables).toEqual(['u2'])
  })
})

describe('disponibilidad (R5, S-14, S-25)', () => {
  const soloFinDeSemana = disponibilidadCompleta().map((r, i) => (i === 0 || i === 5 || i === 6 ? r : null))
  it('compara con el día y la hora de vencimiento', () => {
    const u = usuario({ disponibilidad: disponibilidadCompleta('08:00', '12:00') })
    expect(estaDisponible(u, en(60))).toBe(true) // 11:00
    expect(estaDisponible(u, en(180))).toBe(false) // 13:00
  })
  it('un día sin rango no está disponible', () => {
    expect(estaDisponible(usuario({ disponibilidad: soloFinDeSemana }), en(60))).toBe(false)
  })
  it('solo ofrece staff activo', () => {
    const lista = [usuario(), usuario({ id: 'a', perfil: 'admin' }), usuario({ id: 'x', activo: false })]
    expect(disponiblesPara(lista, en(60)).map((u) => u.id)).toEqual(['u1'])
  })
  it('resume la disponibilidad en una línea', () => {
    expect(resumenDisponibilidad(usuario({ disponibilidad: disponibilidadCompleta() }))).toBe('Todos los días, 08:00 a 22:00')
    expect(resumenDisponibilidad(usuario({ disponibilidad: soloFinDeSemana }))).toBe('Vie, Sáb, Dom, 08:00 a 22:00')
  })
})

describe('editar y eliminar tareas (R12, R13, R20, R23)', () => {
  it('no se edita en ejecución ni completada', () => {
    expect(puedeEditar(marcarPaso(tarea(), 0, 'u1'), AHORA, 'adm').ok).toBe(false)
    expect(puedeEditar(tarea({ completadaPor: 'u1' }), AHORA, 'adm').ok).toBe(false)
  })
  it('si otro administrador la edita, queda solo para ver', () => {
    const p = puedeEditar(tarea({ enEdicionPor: 'otro' }), AHORA, 'adm')
    expect(p.ok).toBe(false)
    expect(p.editaOtro).toBe('otro')
    expect(puedeEditar(tarea({ enEdicionPor: 'adm' }), AHORA, 'adm').ok).toBe(true)
  })
  it('las completadas no se borran y la eliminada se oculta', () => {
    expect(puedeEliminar(tarea({ completadaPor: 'u1' }), AHORA, 'adm').ok).toBe(false)
    const e = eliminarTarea(tarea())
    expect(gruposTablero([e], AHORA).pendientes).toHaveLength(0)
    expect(tareasVisiblesAlStaff([e], 'u1')).toHaveLength(0)
    expect(choqueDeHora([e], 'u1', e.vence, AHORA)).toBeUndefined()
  })
  it('reasignar una vencida la devuelve a pendiente y conserva los pasos (S-22)', () => {
    const vencida = { ...marcarPaso(tarea({ vence: en(-10) }), 0, 'u1') }
    expect(estadoDe(vencida, AHORA)).toBe('vencida')
    const r = aplicarEdicion(vencida, { titulo: 'Tarea', lugar: 'Casa Blanca', vence: en(120), pasos: vencida.pasos, responsables: ['u2'], urgente: false }, AHORA)
    expect(estadoDe(r, AHORA)).toBe('pendiente')
    expect(r.pasos[0].hecho).toBe(true)
  })
  it('choque de hora no se compara con la misma tarea al editar', () => {
    const t = tarea({ id: 'x' })
    expect(choqueDeHora([t], 'u1', t.vence, AHORA, 'x')).toBeUndefined()
  })
})

describe('lugares (R8)', () => {
  it('agrega sin repetir ni dejar vacío', () => {
    expect(agregarLugar(['Casa Blanca'], '  Aula   B-201 ').lugares).toEqual(['Casa Blanca', 'Aula B-201'])
    expect(agregarLugar(['Casa Blanca'], 'casa blanca').ok).toBe(false)
    expect(agregarLugar(['Casa Blanca'], '   ').ok).toBe(false)
  })
})
