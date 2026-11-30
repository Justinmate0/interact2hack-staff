import type { Tarea, Usuario } from '../dominio/tareas'

// Datos de ejemplo SOLO para el prototipo. No son datos reales del cliente.
export const USUARIOS: Usuario[] = [
  { id: 'admin', nombre: 'Administrador master', telefono: '0990000000', perfil: 'admin' },
  { id: 'ana', nombre: 'Ana Torres', telefono: '0991111111', perfil: 'staff' },
  { id: 'luis', nombre: 'Luis Vega', telefono: '0992222222', perfil: 'staff' },
  { id: 'mia', nombre: 'Mía Salazar', telefono: '0993333333', perfil: 'staff' },
]

const MIN = 60000
const pasos = (...t: string[]) => t.map((texto) => ({ texto, hecho: false }))

// Fechas relativas a "ahora" para que el prototipo siempre muestre los cinco estados.
export function tareasIniciales(ahora: number): Tarea[] {
  const en = (min: number) => new Date(ahora + min * MIN).toISOString()
  const base = { urgente: false, ejecutaPor: null, completadaPor: null, observaciones: '' }
  return [
    { ...base, id: 't1', titulo: 'Armar el registro de asistentes', lugar: 'Casa Blanca', vence: en(40),
      pasos: pasos('Colocar las mesas', 'Imprimir las listas', 'Probar el lector de QR'), responsables: ['ana'] },
    { ...base, id: 't2', titulo: 'Revisar luces y sonido', lugar: 'Teatro Calderón de la Barca', vence: en(240),
      pasos: pasos('Encender el mezclador', 'Probar micrófonos', 'Revisar la iluminación'), responsables: ['ana', 'luis'] },
    { ...base, id: 't3', titulo: 'Decorar el patio', lugar: 'Patio del Da Vinci', vence: en(180),
      pasos: pasos('Colgar los letreros', 'Poner las plantas'), responsables: [] },
    { ...base, id: 't4', titulo: 'Entregar camisetas del staff', lugar: 'Salón Azul', vence: en(-30),
      pasos: pasos('Contar las camisetas', 'Repartirlas'), responsables: ['luis'] },
    { ...base, id: 't5', titulo: 'Reponer agua en el teatro', lugar: 'Teatro Shakespeare', vence: en(120),
      pasos: pasos('Llevar las botellas', 'Llenar las neveras'), responsables: [], urgente: true },
    { ...base, id: 't6', titulo: 'Probar el proyector', lugar: 'Salón Azul', vence: en(-300),
      pasos: [{ texto: 'Conectar el cable', hecho: true }, { texto: 'Revisar la imagen', hecho: true }],
      responsables: ['mia'], ejecutaPor: 'mia', completadaPor: 'mia' },
  ]
}
