import { expect, test } from '@playwright/test'
import { entrarComo } from './sesion-simulada'

// Spec 13 (H-44, H-45, H-47): pulido e icono de la app. Sesión y datos simulados.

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
  // H-46.c: las fuentes precargadas existen.
  for (const href of await page.locator('link[rel="preload"][as="font"]').evaluateAll((l) => l.map((e) => e.getAttribute('href')))) {
    expect((await request.get(href!)).status(), href!).toBe(200)
  }
  // El color del manifiesto es el de --color-franja (no puede leer variables CSS).
  const franja = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-franja').trim())
  expect((m as unknown as { theme_color: string }).theme_color.toLowerCase()).toBe(franja.toLowerCase())
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content', 'Staff I2H')
})
