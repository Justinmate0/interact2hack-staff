import { expect, test } from '@playwright/test'
import { entrarComo } from './sesion-simulada'

// Spec 13 (H-44 a H-47): pulido, carga por perfil e icono de la app. Sesión y datos simulados.

test('con un paso pendiente el botón dice «Falta 1 paso para finalizar» (H-44.a)', async ({ page }) => {
  await entrarComo(page, 'staff')
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page.getByRole('button', { name: 'Falta 1 paso para finalizar' })).toBeVisible()
})

test('cada marcador del mapa es un solo control, sin «Map marker» (H-45.a)', async ({ page }) => {
  await entrarComo(page, 'admin')
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: /Mapa/ }).click()
  const marcadores = page.locator('.marcador-lugar')
  await expect(marcadores).toHaveCount(2)
  for (const m of await marcadores.all()) {
    await expect(m).not.toHaveAttribute('role', 'button')
    await expect(m).not.toHaveAttribute('aria-label', 'Map marker')
    await expect(m).not.toHaveAttribute('tabindex', /.*/)
    await expect(m.getByRole('button')).toHaveCount(1)
  }
})

for (const [quien, ajena] of [['staff', 'Admin'], ['admin', 'Staff']] as const) {
  test(`como ${quien} no se descarga la pantalla de ${ajena.toLowerCase()} (H-46.a)`, async ({ page }) => {
    const pedidos: string[] = []
    page.on('request', (r) => { if (r.url().endsWith('.js')) pedidos.push(new URL(r.url()).pathname) })
    await entrarComo(page, quien)
    await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible()
    const propia = quien === 'staff' ? 'Staff' : 'Admin'
    expect(pedidos.some((p) => p.includes(`/${propia}-`))).toBe(true)
    expect(pedidos.some((p) => p.includes(`/${ajena}-`))).toBe(false)
  })
}

test('icono y manifiesto para la pantalla de inicio (H-47)', async ({ page, request }) => {
  await page.goto('/')
  const enlace = (rel: string) => page.locator(`link[rel="${rel}"]`).first().getAttribute('href')
  const manifiesto = await enlace('manifest')
  expect(manifiesto).toBeTruthy()
  const r = await request.get(manifiesto!)
  expect(r.status()).toBe(200)
  const m = await r.json() as { short_name: string; display: string; icons: { src: string; sizes: string }[] }
  expect(m.short_name).toBe('Staff I2H')
  expect(m.display).toBe('standalone')
  expect(m.icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))
  const iconos = [await enlace('icon'), await enlace('apple-touch-icon'), ...m.icons.map((i) => i.src)]
  for (const src of iconos) {
    const i = await request.get(src!)
    expect(i.status(), src!).toBe(200)
    expect(i.headers()['content-type'], src!).toBe('image/png')
  }
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content', 'Staff I2H')
})
