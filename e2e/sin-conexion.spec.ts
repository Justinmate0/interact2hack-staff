import { expect, test } from '@playwright/test'
import { entrarComo, SUPABASE, STAFF } from './sesion-simulada'

// Spec 17 (H-58, H-59): trabajar sin conexión. Sesión y datos simulados.
const COLA = `i2h-cola-${STAFF}`

async function abrirMesa(page: import('@playwright/test').Page) {
  await page.locator('main .lista .tarjeta').filter({ hasText: 'Armar la mesa de registro' }).click()
}

test('sin conexión se marca un paso y queda por enviar; al volver se envía (H-58.a a H-58.c)', async ({ page, context }) => {
  await entrarComo(page, 'staff')
  await abrirMesa(page)
  await context.setOffline(true)
  const paso = page.getByRole('checkbox', { name: /Dejar las credenciales/ })
  await expect(paso).toBeEnabled()
  await page.locator('.paso').filter({ hasText: 'Dejar las credenciales' }).click()
  await expect(paso).toBeChecked()
  await expect(page.getByText(/Sin conexión · 1 cambio por enviar/).first()).toBeVisible()
  expect(await page.evaluate((k) => localStorage.getItem(k), COLA)).toContain('"pasoId":"p4"')
  const pedido = page.waitForRequest((r) => r.url() === `${SUPABASE}/rest/v1/rpc/marcar_paso`)
  await context.setOffline(false)
  expect((await pedido).postDataJSON()).toEqual({ p_paso: 'p4', p_hecho: true })
  await expect(page.getByText(/cambio por enviar/)).toHaveCount(0)
  expect(await page.evaluate((k) => localStorage.getItem(k), COLA)).toBeNull()
})

test('lo que quedó guardado se envía al abrir la app (H-58.b)', async ({ page }) => {
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [COLA, JSON.stringify([
    { tipo: 'observaciones', id: 'c1', tareaId: 't3', texto: 'Faltan 20 credenciales', cuando: 1 },
  ])] as const)
  const pedido = page.waitForRequest((r) => r.url() === `${SUPABASE}/rest/v1/rpc/guardar_observaciones`)
  await entrarComo(page, 'staff')
  expect((await pedido).postDataJSON()).toEqual({ p_tarea: 't3', p_texto: 'Faltan 20 credenciales' })
})

test('si el servidor no acepta un cambio, avisa el motivo y lo descarta (H-58.d)', async ({ page, context }) => {
  await entrarComo(page, 'staff')
  await page.route(`${SUPABASE}/rest/v1/rpc/marcar_paso`, (r) => r.fulfill({
    status: 400, contentType: 'application/json', body: JSON.stringify({ code: 'P0001', message: 'Otra persona la está ejecutando.' }),
  }))
  await abrirMesa(page)
  await context.setOffline(true)
  await page.locator('.paso').filter({ hasText: 'Dejar las credenciales' }).click()
  await context.setOffline(false)
  await expect(page.getByText(/No se guardó un cambio: Otra persona la está ejecutando\./).first()).toBeVisible()
  await expect(page.getByText(/cambio por enviar/)).toHaveCount(0)
})

test('finalizar necesita conexión (H-58.e)', async ({ page, context }) => {
  await entrarComo(page, 'staff')
  await abrirMesa(page)
  await context.setOffline(true)
  await page.locator('.paso').filter({ hasText: 'Dejar las credenciales' }).click()
  await expect(page.getByRole('button', { name: 'Para finalizar necesitas conexión' })).toBeDisabled()
})

test.describe('con la app instalada (H-59)', () => {
  test.use({ serviceWorkers: 'allow' })
  test('abre sin conexión con los últimos datos (H-59.a, H-59.b)', async ({ page, context }) => {
    await entrarComo(page, 'staff')
    await expect(page.locator('main .lista .tarjeta').first()).toBeVisible()
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
    await page.reload() // la segunda carga ya la controla el service worker
    await page.locator('.arranque').click()
    await expect(page.locator('main .lista .tarjeta').first()).toBeVisible()
    await context.setOffline(true)
    await page.reload()
    await page.locator('.arranque').click()
    await expect(page.getByText('Armar la mesa de registro').first()).toBeVisible()
    await expect(page.getByText(/Sin conexión/).first()).toBeVisible()
  })
})
