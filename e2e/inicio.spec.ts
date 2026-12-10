import { expect, test } from '@playwright/test'

// H-32: inicio animado.
test('el inicio muestra los avisos que caen y después la bienvenida', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('status', { name: 'Cargando Staff Interact2Hack' })).toBeVisible()
  await expect(page.locator('.aviso-inicio')).toHaveCount(5)
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible({ timeout: 4000 })
})

test('un toque salta el inicio (H-32.c)', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.arranque')).toBeVisible()
  const inicio = Date.now()
  await page.locator('.arranque').click()
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()
  expect(Date.now() - inicio).toBeLessThan(1500) // antes del tope de 1,8 s
})

test('una tecla también salta el inicio', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.arranque')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible({ timeout: 1500 })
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
