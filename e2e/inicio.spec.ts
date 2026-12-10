import { expect, test } from '@playwright/test'

// H-32: inicio animado. El reloj de la página es falso y está pausado (page.clock): el tiempo solo avanza
// cuando la prueba lo pide, así que la bienvenida solo puede llegar por el salto o por el tope de 1,8 s.
const T0 = new Date('2026-12-14T10:00:00-05:00').getTime()
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: T0 })
  await page.clock.pauseAt(T0 + 1000)
})

test('el inicio muestra los avisos que caen y llega a la bienvenida en 1,8 s (H-32.a, H-32.b)', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('status', { name: 'Cargando Staff Interact2Hack' })).toBeVisible()
  await expect(page.locator('.aviso-inicio')).toHaveCount(5)
  await page.clock.runFor(1700)
  await expect(page.locator('.arranque')).toBeVisible() // antes del tope sigue el inicio
  await page.clock.runFor(150)
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()
})

test('anuncia «Cargando Staff Interact2Hack» a lectores de pantalla (H-32.e)', async ({ page }) => {
  await page.goto('/')
  await page.clock.runFor(100)
  await expect(page.locator('.arranque .solo-lector')).toHaveText('Cargando Staff Interact2Hack')
  await expect(page.locator('.arranque-escena')).toHaveAttribute('aria-hidden', 'true')
})

test('un toque salta el inicio (H-32.c)', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.arranque')).toBeVisible()
  await page.locator('.arranque').click()
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()
})

test('una tecla también salta el inicio', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.arranque')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()
})

test.describe('con movimiento reducido (H-32.d)', () => {
  test.use({ reducedMotion: 'reduce' })
  test('el inicio es el logo quieto, sin avisos que caen', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.arranque .logo')).toBeVisible()
    await expect(page.locator('.aviso-inicio')).toHaveCount(0)
    const filtro = await page.locator('.arranque-logo').evaluate((el) => getComputedStyle(el).filter)
    expect(filtro === 'none' || filtro === 'blur(0px)').toBe(true)
  })
})
