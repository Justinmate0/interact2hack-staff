import type { Tarea } from '../dominio/tareas'
import type { Usuario } from '../dominio/usuarios'
import { LUGARES_INICIALES, tareasIniciales, USUARIOS_INICIALES } from './semilla'

// Datos del prototipo guardados en el navegador. Se comparten entre pestañas del mismo
// navegador (así se puede probar R13 con dos administradores), pero no entre dispositivos.
export interface Datos {
  version: 2
  tareas: Tarea[]
  usuarios: Usuario[]
  lugares: string[]
}

const CLAVE = 'i2h-prototipo-datos-v2'
const CLAVE_SESION = 'i2h-sesion'

export function datosIniciales(ahora = Date.now()): Datos {
  return { version: 2, tareas: tareasIniciales(ahora), usuarios: USUARIOS_INICIALES, lugares: LUGARES_INICIALES }
}

function valido(d: unknown): d is Datos {
  const x = d as Datos
  return !!x && x.version === 2 && Array.isArray(x.tareas) && Array.isArray(x.usuarios) && Array.isArray(x.lugares)
}

export function leerDatos(): Datos {
  try {
    const g = localStorage.getItem(CLAVE)
    if (g) {
      const d = JSON.parse(g)
      if (valido(d)) return d
    }
  } catch { /* sin almacenamiento: se usan los datos de ejemplo */ }
  return datosIniciales()
}

export function guardarDatos(d: Datos) {
  try { localStorage.setItem(CLAVE, JSON.stringify(d)) } catch { /* ignorar */ }
}

// Avisa cuando otra pestaña cambió los datos.
export function alCambiarEnOtraPestana(cb: (d: Datos) => void): () => void {
  const f = (e: StorageEvent) => {
    if (e.key !== CLAVE || !e.newValue) return
    try {
      const d = JSON.parse(e.newValue)
      if (valido(d)) cb(d)
    } catch { /* ignorar */ }
  }
  window.addEventListener('storage', f)
  return () => window.removeEventListener('storage', f)
}

// La sesión es por pestaña: dos pestañas pueden tener usuarios distintos.
export function leerSesion(): string | null {
  try { return sessionStorage.getItem(CLAVE_SESION) } catch { return null }
}
export function guardarSesion(id: string | null) {
  try {
    if (id) sessionStorage.setItem(CLAVE_SESION, id)
    else sessionStorage.removeItem(CLAVE_SESION)
  } catch { /* ignorar */ }
}
