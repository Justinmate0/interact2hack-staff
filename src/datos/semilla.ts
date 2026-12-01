import { LUGARES, type Tarea } from '../dominio/tareas'
import { disponibilidadCompleta, type Usuario } from '../dominio/usuarios'

// Datos de ejemplo SOLO para el prototipo. No son datos reales del cliente.
// Las contraseñas están a la vista porque es un prototipo sin servidor.
const soloFinDeSemana = disponibilidadCompleta('07:00', '23:00').map((r, i) => (i === 0 || i === 5 || i === 6 ? r : null))
const tardes = disponibilidadCompleta('14:00', '23:00')

export const USUARIOS_INICIALES: Usuario[] = [
  { id: 'admin', nombre: 'Administrador master', correo: 'master@usfq.edu.ec', telefono: '0990000000', perfil: 'admin', contrasena: 'master123', activo: true, master: true },
  { id: 'carla', nombre: 'Carla Ruiz', correo: 'carla.ruiz@usfq.edu.ec', telefono: '0994444444', perfil: 'admin', contrasena: 'admin123', activo: true },
  { id: 'ana', nombre: 'Ana Torres', correo: 'ana.torres@estud.usfq.edu.ec', telefono: '0991111111', perfil: 'staff', contrasena: 'staff123', activo: true, disponibilidad: disponibilidadCompleta('07:00', '23:59') },
  { id: 'luis', nombre: 'Luis Vega', correo: 'luis.vega@estud.usfq.edu.ec', telefono: '0992222222', perfil: 'staff', contrasena: 'staff123', activo: true, disponibilidad: disponibilidadCompleta('07:00', '23:59') },
  { id: 'mia', nombre: 'Mía Salazar', correo: 'mia.salazar@estud.usfq.edu.ec', telefono: '0993333333', perfil: 'staff', contrasena: 'staff123', activo: true, disponibilidad: tardes },
  { id: 'pablo', nombre: 'Pablo Mena', correo: 'pablo.mena@estud.usfq.edu.ec', telefono: '0995555555', perfil: 'staff', contrasena: 'staff123', activo: true, disponibilidad: soloFinDeSemana },
]

export const LUGARES_INICIALES = [...LUGARES]

const MIN = 60000
const pasos = (...t: string[]) => t.map((texto) => ({ texto, hecho: false }))

// Fechas relativas a "ahora" para que el prototipo siempre muestre los cinco estados.
export function tareasIniciales(ahora: number): Tarea[] {
  const en = (min: number) => new Date(ahora + min * MIN).toISOString()
  const base = { urgente: false, ejecutaPor: null, completadaPor: null, observaciones: '', eliminada: false, enEdicionPor: null }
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
      responsables: ['mia'], ejecutaPor: 'mia', completadaPor: 'mia', observaciones: 'El cable HDMI del Salón Azul está flojo, conviene cambiarlo.' },
    { ...base, id: 't7', titulo: 'Montar la mesa de premios', lugar: 'Teatro Calderón de la Barca', vence: en(150),
      pasos: [{ texto: 'Traer los trofeos', hecho: true }, { texto: 'Poner el mantel', hecho: false }, { texto: 'Ordenar los premios', hecho: false }],
      responsables: ['mia'], ejecutaPor: 'mia' },
  ]
}
