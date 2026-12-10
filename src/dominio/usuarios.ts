// Reglas de usuarios y acceso (PRD R1 a R6), en funciones puras.
import { estadoDe, type Tarea, type Permiso } from './tareas'

export interface Rango {
  desde: string // 'HH:MM'
  hasta: string
}

export type Perfil = 'admin' | 'staff'

export interface Usuario {
  id: string
  nombre: string
  correo: string // correo institucional (R2)
  telefono: string
  perfil: Perfil // R1: uno u otro, nunca los dos
  contrasena?: string // solo en pruebas; la contraseña real la guarda y cifra Supabase Auth, nunca llega aquí
  activo: boolean // S-06: eliminar lo oculta
  master?: boolean // R3
  disponibilidad?: (Rango | null)[] // R5, S-25: un rango por día, índice 0 = domingo
  entrega?: 'correo' | 'persona' // R4, S-01
}

// Lunes primero, como se lee en Ecuador. El número es el de Date.getDay().
export const DIAS: { n: number; nombre: string }[] = [
  { n: 1, nombre: 'Lunes' }, { n: 2, nombre: 'Martes' }, { n: 3, nombre: 'Miércoles' }, { n: 4, nombre: 'Jueves' },
  { n: 5, nombre: 'Viernes' }, { n: 6, nombre: 'Sábado' }, { n: 0, nombre: 'Domingo' },
]

export const disponibilidadCompleta = (desde = '08:00', hasta = '22:00'): (Rango | null)[] =>
  Array.from({ length: 7 }, () => ({ desde, hasta }))

const normal = (c: string) => c.trim().toLowerCase()

// Todos entran con correo y contraseña (PRD §2).
export function autenticar(usuarios: Usuario[], correo: string, contrasena: string): Usuario | null {
  return usuarios.find((u) => u.activo && normal(u.correo) === normal(correo) && u.contrasena === contrasena) ?? null
}

export const correoValido = (c: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.trim())

export interface DatosUsuario {
  nombre: string
  correo: string
  telefono: string
}

// R2: tres datos obligatorios; el correo no se repite.
export function validarUsuario(d: DatosUsuario, usuarios: Usuario[], editandoId?: string): Partial<Record<keyof DatosUsuario, string>> {
  const e: Partial<Record<keyof DatosUsuario, string>> = {}
  if (!d.nombre.trim()) e.nombre = 'Escribe el nombre completo.'
  if (!correoValido(d.correo)) e.correo = 'Escribe un correo válido, por ejemplo nombre@usfq.edu.ec.'
  else if (usuarios.some((u) => u.activo && u.id !== editandoId && normal(u.correo) === normal(d.correo))) e.correo = 'Ya existe un usuario con ese correo.'
  if (!/^\d{10}$/.test(d.telefono.replace(/\s/g, ''))) e.telefono = 'Escribe un celular de 10 dígitos.'
  return e
}

export const MINIMO_CONTRASENA = 8
export function validarContrasena(nueva: string, repetida?: string): string {
  if (nueva.length < MINIMO_CONTRASENA) return `Usa al menos ${MINIMO_CONTRASENA} caracteres.`
  if (repetida !== undefined && nueva !== repetida) return 'Las dos contraseñas no coinciden.'
  return ''
}

// R4: cada usuario cambia su contraseña sabiendo la actual.
export function cambiarContrasenaPropia(u: Usuario, actual: string, nueva: string, repetida: string): { ok: boolean; motivo: string; usuario: Usuario } {
  if (u.contrasena !== actual) return { ok: false, motivo: 'La contraseña actual no es correcta.', usuario: u }
  const m = validarContrasena(nueva, repetida)
  if (m) return { ok: false, motivo: m, usuario: u }
  return { ok: true, motivo: '', usuario: { ...u, contrasena: nueva } }
}

// Contraseña inicial sugerida: fácil de dictar en persona.
export function generarContrasena(azar: () => number = Math.random): string {
  const letras = 'abcdefghjkmnpqrstuvwxyz'
  const p = (n: number, c: string) => Array.from({ length: n }, () => c[Math.floor(azar() * c.length)]).join('')
  return `${p(4, letras)}-${p(4, '23456789')}`
}

// R3, S-17: nadie elimina al master y nadie se elimina a sí mismo.
export function puedeEliminarUsuario(u: Usuario, actualId: string): Permiso {
  if (u.master) return { ok: false, motivo: 'El administrador master no se puede eliminar.' }
  if (u.id === actualId) return { ok: false, motivo: 'No puedes eliminarte a ti mismo.' }
  return { ok: true, motivo: '' }
}

// S-24: sus completadas se conservan; en las demás pierde su lugar, y si era el único la tarea queda sin asignar.
export function quitarDeTareas(tareas: Tarea[], usuarioId: string, ahora: number): Tarea[] {
  return tareas.map((t) => {
    if (t.eliminada || estadoDe(t, ahora) === 'completada') return t
    if (!t.responsables.includes(usuarioId) && t.ejecutaPor !== usuarioId) return t
    return { ...t, responsables: t.responsables.filter((r) => r !== usuarioId), ejecutaPor: t.ejecutaPor === usuarioId ? null : t.ejecutaPor }
  })
}

const minutosDelDia = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

// R5, S-14: disponible en el día y la hora de vencimiento de la tarea.
export function estaDisponible(u: Usuario, venceIso: string): boolean {
  if (u.perfil !== 'staff' || !u.activo) return false
  if (!u.disponibilidad) return true
  const f = new Date(venceIso)
  const r = u.disponibilidad[f.getDay()]
  if (!r) return false
  const m = f.getHours() * 60 + f.getMinutes()
  return m >= minutosDelDia(r.desde) && m <= minutosDelDia(r.hasta)
}

export function disponiblesPara(usuarios: Usuario[], venceIso: string): Usuario[] {
  return usuarios.filter((u) => estaDisponible(u, venceIso))
}

// R5, N-15: buscador de responsables. Ignora mayúsculas y tildes.
const sinTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export function buscarPorNombre(usuarios: Usuario[], texto: string): Usuario[] {
  const q = sinTildes(texto.trim())
  return q ? usuarios.filter((u) => sinTildes(u.nombre).includes(q)) : usuarios
}

// Texto corto de la disponibilidad, para la lista de usuarios.
export function resumenDisponibilidad(u: Usuario): string {
  if (!u.disponibilidad) return 'Siempre disponible'
  const dias = DIAS.filter((d) => u.disponibilidad![d.n])
  if (dias.length === 0) return 'Sin disponibilidad'
  const r = u.disponibilidad[dias[0].n]!
  const iguales = dias.every((d) => u.disponibilidad![d.n]!.desde === r.desde && u.disponibilidad![d.n]!.hasta === r.hasta)
  const nombres = dias.length === 7 ? 'Todos los días' : dias.map((d) => d.nombre.slice(0, 3)).join(', ')
  return iguales ? `${nombres}, ${r.desde} a ${r.hasta}` : `${nombres}, horarios distintos`
}
