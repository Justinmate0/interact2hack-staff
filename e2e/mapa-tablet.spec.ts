import { expect, test, type Page } from '@playwright/test'

// Spec 12 (H-41 a H-43): mapa más claro y tablet. La sesión y la base de datos son simuladas:
// ver e2e/sesion-simulada.ts.
import { entrarComo } from './sesion-simulada'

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
