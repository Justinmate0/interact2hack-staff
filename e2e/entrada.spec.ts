import { expect, test, type Page } from '@playwright/test'

const SUPABASE = 'https://e2e.supabase.invalid'

async function medirControles(page: Page, selector: string) {
  const tamanos = await page.locator(selector).evaluateAll((els) =>
    els.map((el) => ({ texto: (el.textContent || el.getAttribute('aria-label') || el.id).trim(), alto: el.getBoundingClientRect().height })))
  return tamanos.filter((t) => t.alto < 44)
}

async function abrirEntrada(page: Page) {
  await page.goto('/')
  await page.locator('.arranque').click()
  const chicosBienvenida = await medirControles(page, '.bienvenida button:visible')
  expect(chicosBienvenida, JSON.stringify(chicosBienvenida)).toEqual([])
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page.getByRole('dialog', { name: 'Iniciar sesión' })).toBeVisible()
}

// R1, §7.17: el botón Entrar espera un correo válido y una contraseña.
test('Entrar queda deshabilitado hasta tener correo válido y contraseña', async ({ page }) => {
  await abrirEntrada(page)
  const entrar = page.getByRole('button', { name: 'Entrar' })
  await expect(entrar).toBeDisabled()
  await expect(page.getByText('Escribe tu correo y tu contraseña para entrar.')).toBeVisible()
  await page.getByLabel('Correo institucional').fill('no-es-un-correo')
  await page.getByLabel('Contraseña', { exact: true }).fill('algo')
  await expect(entrar).toBeDisabled()
  await page.getByLabel('Correo institucional').fill('persona@usfq.edu.ec')
  await expect(entrar).toBeEnabled()
})

// R1: con credenciales malas, un mensaje que no dice cuál de los dos está mal. El servidor es simulado.
test('credenciales incorrectas muestran el aviso de error', async ({ page }) => {
  let pidio = false
  await page.route(`${SUPABASE}/auth/v1/token**`, async (ruta) => {
    pidio = true
    await ruta.fulfill({ status: 400, contentType: 'application/json',
      body: JSON.stringify({ code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' }) })
  })
  await abrirEntrada(page)
  await page.getByLabel('Correo institucional').fill('persona@usfq.edu.ec')
  await page.getByLabel('Contraseña', { exact: true }).fill('incorrecta')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText('Correo o contraseña incorrectos.')).toBeVisible()
  expect(pidio).toBe(true)
})

// DESIGN §8: controles de 44 px o más (bienvenida y hoja) y nada se sale a los lados a 390 px.
test('controles de 44 px y sin desplazamiento horizontal', async ({ page }) => {
  await abrirEntrada(page)
  const chicos = await medirControles(page, '.hoja button:visible, .hoja input:visible')
  expect(chicos, JSON.stringify(chicos)).toEqual([])
  const ancho = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(ancho).toBeLessThanOrEqual(390)
})
