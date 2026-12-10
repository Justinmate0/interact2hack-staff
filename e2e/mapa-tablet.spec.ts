import { expect, test, type Page } from '@playwright/test'

// Spec 12 (H-41 a H-43): mapa más claro y tablet. La sesión y la base de datos son simuladas:
// la sesión se guarda en localStorage como lo hace supabase-js y cada tabla responde con datos de ejemplo.
// Nunca se toca el Supabase real ni se escribe una contraseña.
const SUPABASE = 'https://e2e.supabase.invalid'
const CLAVE_SESION = 'sb-e2e-auth-token' // supabase-js: sb-<primera parte del host>-auth-token
const ADMIN = 'a0000000-0000-4000-8000-000000000001'
const STAFF = 'a0000000-0000-4000-8000-000000000002'
const L = { casa: 'l1', teatro: 'l2', salon: 'l3', patio: 'l4' }

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
function sesion(id: string, correo: string) {
  const exp = Math.floor(Date.now() / 1000) + 3600
  const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, exp, role: 'authenticated', aud: 'authenticated', email: correo })}.firma`
  return {
    access_token: jwt, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'refresco-ficticio',
    user: { id, aud: 'authenticated', role: 'authenticated', email: correo, app_metadata: {}, user_metadata: {}, created_at: '2026-12-01T00:00:00Z' },
  }
}

function filas() {
  const en = (min: number) => new Date(Date.now() + min * 60000).toISOString()
  const perfil = (id: string, nombre: string, perfil: 'admin' | 'staff') => ({
    id, nombre, correo: `${nombre.toLowerCase()}@usfq.edu.ec`, telefono: '0990000000', perfil, master: perfil === 'admin', activo: true,
    disponibilidad: null, entrega: 'persona', foto: null,
  })
  const tarea = (id: string, titulo: string, lugar: string, vence: string, ejecuta: string | null = null) => ({
    id, titulo, lugar_id: lugar, vence, urgente: false, ejecuta_por: ejecuta, completada_por: null, completada_antes_por: null,
    indicaciones: '', reabierta_veces: 0, observaciones: '', eliminada: false, en_edicion_por: null, en_edicion_desde: null,
  })
  return {
    perfiles: [perfil(ADMIN, 'Admin', 'admin'), perfil(STAFF, 'Ana', 'staff')],
    lugares: [
      { id: L.casa, nombre: 'Casa Blanca', lat: -0.19677, lng: -78.43511 },
      { id: L.patio, nombre: 'Patio del Da Vinci', lat: null, lng: null },
      { id: L.salon, nombre: 'Salón Azul', lat: null, lng: null },
      { id: L.teatro, nombre: 'Teatro Calderón de la Barca', lat: -0.19599, lng: -78.43607 },
    ],
    tareas: [
      tarea('t1', 'Revisar sillas', L.casa, en(-10)),
      tarea('t2', 'Probar el sonido', L.teatro, en(180)),
      tarea('t3', 'Armar la mesa de registro', L.salon, en(120), STAFF),
    ],
    pasos: [
      { id: 'p1', tarea_id: 't1', orden: 1, texto: 'Contar sillas', hecho: false, quitado: false },
      { id: 'p2', tarea_id: 't2', orden: 1, texto: 'Probar micrófonos', hecho: false, quitado: false },
      { id: 'p3', tarea_id: 't3', orden: 1, texto: 'Poner el mantel', hecho: true, quitado: false },
      { id: 'p4', tarea_id: 't3', orden: 2, texto: 'Dejar las credenciales', hecho: false, quitado: false },
    ],
    tarea_responsables: ['t1', 't2', 't3'].map((t) => ({ tarea_id: t, usuario_id: STAFF, quitado: false })),
  }
}

// Mapa base sin internet: un estilo vacío con solo el fondo, para no depender de OpenFreeMap.
const ESTILO_VACIO = { version: 8, sources: {}, layers: [{ id: 'fondo', type: 'background', paint: { 'background-color': '#EDE8F7' } }] }

async function entrarComo(page: Page, quien: 'admin' | 'staff') {
  const datos = filas()
  await page.route(`${SUPABASE}/rest/v1/**`, async (ruta) => {
    const tabla = new URL(ruta.request().url()).pathname.split('/').pop() as keyof ReturnType<typeof filas>
    if (ruta.request().method() !== 'GET' || !(tabla in datos)) return ruta.fulfill({ status: 204, body: '' })
    await ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(datos[tabla]) })
  })
  await page.route(`${SUPABASE}/auth/v1/**`, (ruta) => ruta.fulfill({ status: 200, contentType: 'application/json', body: '{}' }))
  await page.route('https://tiles.openfreemap.org/**', (ruta) =>
    ruta.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ESTILO_VACIO) }))
  const s = quien === 'admin' ? sesion(ADMIN, 'admin@usfq.edu.ec') : sesion(STAFF, 'ana@usfq.edu.ec')
  await page.addInitScript(([clave, valor]) => {
    localStorage.setItem(clave, valor)
    localStorage.setItem('i2h-guia-admin', '1')
    localStorage.setItem('i2h-guia-staff', '1')
  }, [CLAVE_SESION, JSON.stringify(s)] as const)
  await page.goto('/')
  await page.locator('.arranque').click()
}

const sinScrollHorizontal = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

async function controlesChicos(page: Page, selector: string) {
  const t = await page.locator(selector).evaluateAll((els) =>
    // Tamaño de diseño (offset*), no el visual: así una animación de entrada no cambia la medida.
    els.map((el) => ({ texto: (el.textContent || el.getAttribute('aria-label') || '').trim(), alto: (el as HTMLElement).offsetHeight, ancho: (el as HTMLElement).offsetWidth })))
  return t.filter((x) => x.alto < 44 || x.ancho < 44)
}

test.describe('mapa en iPad vertical (820 × 1180)', () => {
  test.use({ viewport: { width: 820, height: 1180 } })

  test('leyenda con texto y lugares del más urgente al menos urgente (H-41.a, H-41.b, R22)', async ({ page }) => {
    await entrarComo(page, 'admin')
    await page.getByRole('button', { name: 'Mapa' }).first().click()
    await expect(page.getByRole('heading', { name: 'Qué significa cada color' })).toBeVisible()
    await expect(page.locator('.leyenda-colores li')).toHaveText([
      'Vencida', 'Atrasada', 'Por vencer', 'En ejecución', 'Pendiente', 'Sin asignar', 'Todo completado', 'Sin tareas'])
    await expect(page.locator('.lugar-fila strong')).toHaveText(['Casa Blanca', 'Salón Azul', 'Teatro Calderón de la Barca', 'Patio del Da Vinci'])
    await expect(page.locator('.lugar-fila .pildora-lugar')).toHaveText(['1 vencida', '1 en ejecución', '1 pendiente', 'Sin tareas'])
    // Un lugar sin coordenadas se ofrece para ubicar; uno ubicado se puede ver en el mapa.
    await expect(page.getByRole('button', { name: 'Ver Casa Blanca en el mapa' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Ubicar Salón Azul en el mapa' })).toBeVisible()
    expect(await sinScrollHorizontal(page)).toBe(true)
    expect(await controlesChicos(page, '.lista-lugares button:visible')).toEqual([])
  })

  test('«Ver» vuela al marcador, lo resalta y le pasa el foco; no se repite al volver de la lista (H-41.c, H-41.d)', async ({ page }) => {
    await entrarComo(page, 'admin')
    await page.getByRole('button', { name: 'Mapa' }).first().click()
    const marcador = page.getByRole('button', { name: /^Casa Blanca\. 1 vencida/ })
    await expect(marcador).toBeVisible({ timeout: 15000 })
    await page.getByRole('button', { name: 'Ver Casa Blanca en el mapa' }).click()
    await expect(marcador).toBeFocused()
    await expect(page.locator('.marcador-lugar.resaltado')).toHaveCount(1)
    await expect(page.locator('.marcador-lugar.resaltado')).toContainText('Casa Blanca')
    // Mover el mapa quita el resaltado.
    const lienzo = page.locator('.mapa-3d-lienzo canvas')
    const caja = (await lienzo.boundingBox())!
    await page.mouse.move(caja.x + 40, caja.y + caja.height - 40)
    await page.mouse.down()
    await page.mouse.move(caja.x + 140, caja.y + caja.height - 80, { steps: 5 })
    await page.mouse.up()
    await expect(page.locator('.marcador-lugar.resaltado')).toHaveCount(0)
    // Ir a la lista y volver no vuelve a resaltar ni a volar.
    await page.getByText('Lista', { exact: true }).click()
    await page.getByText('Mapa 3D', { exact: true }).click()
    await expect(marcador).toBeVisible({ timeout: 15000 })
    await expect(page.locator('.marcador-lugar.resaltado')).toHaveCount(0)
  })

  test('la vista de lista dice cada estado con texto y borde de color (H-42.a)', async ({ page }) => {
    await entrarComo(page, 'admin')
    await page.getByRole('button', { name: 'Mapa' }).first().click()
    await page.getByText('Lista', { exact: true }).click()
    await expect(page.locator('.zona strong')).toHaveText(['Casa Blanca', 'Salón Azul', 'Teatro Calderón de la Barca', 'Patio del Da Vinci'])
    await expect(page.getByRole('button', { name: 'Casa Blanca. 1 tarea activa: 1 vencida' })).toBeVisible()
    await expect(page.locator('.zona.u-sinTareas')).toHaveCount(1)
    expect(await sinScrollHorizontal(page)).toBe(true)
  })
})

test.describe('detalle de la tarea en tablet', () => {
  test('en vertical (768 × 1024) ocupa todo el ancho (H-43.a)', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await entrarComo(page, 'staff')
    await page.getByRole('button', { name: /Armar la mesa de registro/ }).first().click()
    const panel = page.getByRole('dialog', { name: 'Detalle de la tarea' })
    await expect(panel).toBeVisible()
    await expect(page.getByRole('button', { name: 'Mis tareas' }).first()).toBeFocused()
    const ancho = await panel.evaluate((el) => (el as HTMLElement).offsetWidth) // sin la animación de entrada
    expect(ancho).toBe(768)
    expect(await sinScrollHorizontal(page)).toBe(true)
  })

  test('en horizontal (1024 × 768) el fondo y Escape lo cierran y el foco vuelve (H-43.b)', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 })
    await entrarComo(page, 'staff')
    const tarjeta = page.getByRole('button', { name: /Armar la mesa de registro/ }).first()
    await tarjeta.click()
    const panel = page.getByRole('dialog', { name: 'Detalle de la tarea' })
    await expect(panel).toBeVisible()
    await expect(page.locator('.fondo-push')).toBeVisible()
    await page.mouse.click(40, 384) // sobre el fondo, a la izquierda del panel
    await expect(panel).toHaveCount(0)
    await tarjeta.click()
    await expect(panel).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel).toHaveCount(0)
    await expect(tarjeta).toBeFocused()
  })
})

test('a 390 px el mapa no tiene scroll horizontal y sus botones miden 44 px o más (D-13)', async ({ page }) => {
  await entrarComo(page, 'admin')
  await page.getByRole('button', { name: 'Mapa' }).first().click()
  await expect(page.locator('.lugar-fila')).toHaveCount(4)
  expect(await sinScrollHorizontal(page)).toBe(true)
  expect(await controlesChicos(page, '.lista-lugares button:visible, .segmentos label:visible')).toEqual([])
})
