import type { Page } from '@playwright/test'

// Sesión y base de datos simuladas para las pruebas con sesión (specs 12 y 13).
// La sesión se guarda en localStorage como lo hace supabase-js y cada tabla responde con datos de ejemplo.
// Nunca se toca el Supabase real ni se escribe una contraseña.
export const SUPABASE = 'https://e2e.supabase.invalid'
const CLAVE_SESION = 'sb-e2e-auth-token' // supabase-js: sb-<primera parte del host>-auth-token
export const ADMIN = 'a0000000-0000-4000-8000-000000000001'
export const STAFF = 'a0000000-0000-4000-8000-000000000002'
export const L = { casa: 'l1', teatro: 'l2', salon: 'l3', patio: 'l4' }

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
function sesion(id: string, correo: string) {
  const exp = Math.floor(Date.now() / 1000) + 3600
  const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, exp, role: 'authenticated', aud: 'authenticated', email: correo })}.firma`
  return {
    access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'refresco-ficticio',
    user: { id, aud: 'authenticated', role: 'authenticated', email: correo, app_metadata: {}, user_metadata: {}, created_at: '2026-12-01T00:00:00Z' },
  }
}

export function filas() {
  const en = (min: number) => new Date(Date.now() + min * 60000).toISOString()
  const perfil = (id: string, nombre: string, perfil: 'admin' | 'staff') => ({
    id, nombre, correo: `${nombre.toLowerCase()}@usfq.edu.ec`, telefono: '0990000000', perfil, master: perfil === 'admin', activo: true,
    disponibilidad: null, entrega: 'persona', foto: null,
  })
  const tarea = (id: string, titulo: string, lugar: string, vence: string, ejecuta: string | null = null, prioridad = 'normal') => ({
    id, titulo, lugar_id: lugar, vence, urgente: false, prioridad, ejecuta_por: ejecuta, completada_por: null, completada_antes_por: null,
    indicaciones: '', reabierta_veces: 0, observaciones: '', eliminada: false, en_edicion_por: null, en_edicion_desde: null,
  })
  return {
    perfiles: [perfil(ADMIN, 'Admin', 'admin'), perfil(STAFF, 'Ana', 'staff')],
    lugares: [
      { id: L.casa, nombre: 'Casa Blanca', lat: -0.19677, lng: -78.43511, referencia: 'Teatro junto a la plaza de la entrada' },
      { id: L.patio, nombre: 'Patio del Da Vinci', lat: null, lng: null },
      { id: L.salon, nombre: 'Salón Azul', lat: null, lng: null },
      { id: L.teatro, nombre: 'Teatro Calderón de la Barca', lat: -0.19599, lng: -78.43607 },
    ],
    tareas: [
      tarea('t1', 'Revisar sillas', L.casa, en(-10)),
      tarea('t2', 'Probar el sonido', L.teatro, en(180), null, 'alta'),
      tarea('t3', 'Armar la mesa de registro', L.salon, en(120), STAFF),
    ],
    pasos: [
      { id: 'p1', tarea_id: 't1', orden: 1, texto: 'Contar sillas', hecho: false, quitado: false },
      { id: 'p2', tarea_id: 't2', orden: 1, texto: 'Probar micrófonos', hecho: false, quitado: false },
      { id: 'p3', tarea_id: 't3', orden: 1, texto: 'Poner el mantel', hecho: true, quitado: false },
      { id: 'p4', tarea_id: 't3', orden: 2, texto: 'Dejar las credenciales', hecho: false, quitado: false },
    ],
    reportes: [] as object[],
    tarea_responsables: ['t1', 't2', 't3'].map((t) => ({ tarea_id: t, usuario_id: STAFF, quitado: false })),
  }
}

// Mapa base sin internet: un estilo vacío con solo el fondo, para no depender de OpenFreeMap.
const ESTILO_VACIO = { version: 8, sources: {}, layers: [{ id: 'fondo', type: 'background', paint: { 'background-color': '#EDE8F7' } }] }

export async function entrarComo(page: Page, quien: 'admin' | 'staff', { recorrido = false, extra = {} }: { recorrido?: boolean; extra?: Partial<ReturnType<typeof filas>> } = {}) {
  const datos = { ...filas(), ...extra }
  await page.route(`${SUPABASE}/rest/v1/**`, async (ruta) => {
    const tabla = new URL(ruta.request().url()).pathname.split('/').pop() as keyof ReturnType<typeof filas>
    if (ruta.request().method() !== 'GET' || !(tabla in datos)) return ruta.fulfill({ status: 204, body: '' })
    await ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(datos[tabla]) })
  })
  await page.route(`${SUPABASE}/auth/v1/**`, (ruta) => ruta.fulfill({ status: 200, contentType: 'application/json', body: '{}' }))
  await page.route('https://tiles.openfreemap.org/**', (ruta) =>
    ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ESTILO_VACIO) }))
  const s = quien === 'admin' ? sesion(ADMIN, 'admin@usfq.edu.ec') : sesion(STAFF, 'ana@usfq.edu.ec')
  // Con recorrido: true no se marca la guía como vista y sale el recorrido de primera vez (spec 14).
  await page.addInitScript(([clave, valor, vista]) => {
    localStorage.setItem(clave, valor)
    if (vista) {
      localStorage.setItem('i2h-guia-admin', '1')
      localStorage.setItem('i2h-guia-staff', '1')
    }
  }, [CLAVE_SESION, JSON.stringify(s), !recorrido] as const)
  await page.goto('/')
  await page.locator('.arranque').click()
}
