import { expect, test } from '@playwright/test'
import { entrarComo, SUPABASE } from './sesion-simulada'

// Spec 16 (H-54 a H-57): prioridad, búsqueda, «Mi día» y cómo llegar. Sesión y datos simulados.

test('la tarea de prioridad alta lleva su marca y se puede filtrar (H-54.b)', async ({ page }) => {
  await entrarComo(page, 'admin')
  const tarjeta = page.locator('main [id^="tarjeta-"]').filter({ hasText: 'Probar el sonido' })
  await expect(tarjeta.getByText('Prioridad alta')).toBeVisible()
  await page.getByRole('group', { name: 'Filtrar por estado' }).getByRole('button', { name: /Prioridad alta/ }).click()
  await expect(page.locator('main [id^="tarjeta-"]')).toHaveCount(1)
})

test('buscar filtra por título y avisa cuando nada coincide (H-55)', async ({ page }) => {
  await entrarComo(page, 'admin')
  const buscador = page.getByRole('searchbox', { name: 'Buscar tareas' })
  await buscador.fill('SONIDO')
  await expect(page.locator('main [id^="tarjeta-"]')).toHaveCount(1)
  await expect(page.getByText('1 resultado')).toBeVisible()
  await buscador.fill('zzz')
  await expect(page.getByText('Nada coincide con «zzz»')).toBeVisible()
  await page.getByRole('button', { name: 'Borrar búsqueda' }).click()
  await expect(page.locator('main [id^="tarjeta-"]')).toHaveCount(3)
})

test('el staff ve sus tareas agrupadas por tiempo (H-56.a)', async ({ page }) => {
  await entrarComo(page, 'staff')
  await expect(page.getByRole('heading', { name: /Vencidas y atrasadas/ })).toBeVisible()
  expect(await page.locator('.grupo-tiempo').count()).toBeGreaterThanOrEqual(2)
  await page.getByRole('searchbox', { name: 'Buscar tareas' }).fill('mesa')
  await expect(page.locator('main .lista .tarjeta')).toHaveCount(1)
})

test('la ficha de un lugar ubicado ofrece cómo llegar (H-57)', async ({ page }) => {
  await entrarComo(page, 'admin')
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: /Mapa/ }).click()
  await page.getByRole('radio', { name: 'Lista' }).check({ force: true })
  await page.locator('.zona-celda').filter({ hasText: 'Casa Blanca' }).getByRole('button').first().click()
  const ficha = page.getByRole('dialog', { name: 'Casa Blanca' })
  for (const app of ['Google Maps', 'Apple Maps', 'Waze']) {
    const enlace = ficha.getByRole('link', { name: new RegExp(app) })
    await expect(enlace).toHaveAttribute('target', '_blank')
    await expect(enlace).toHaveAttribute('rel', /noopener/)
  }
  await expect(ficha.getByRole('link', { name: /Google Maps/ })).toHaveAttribute('href', /destination=-0\.19677%2C-78\.43511/)
})

test('el formulario guarda la prioridad elegida (H-54.a, H-54.d)', async ({ page }) => {
  await entrarComo(page, 'admin')
  await page.locator('main [id^="tarjeta-"]').filter({ hasText: 'Probar el sonido' }).click()
  await page.getByRole('button', { name: 'Editar' }).click()
  const editar = page.getByRole('dialog', { name: 'Editar tarea' })
  await expect(editar.getByRole('radio', { name: 'Alta' })).toBeChecked()
  await editar.getByText('Baja', { exact: true }).click()
  const pedido = page.waitForRequest((r) => r.url() === `${SUPABASE}/rest/v1/rpc/guardar_tarea_v3`)
  await editar.getByRole('button', { name: 'Guardar cambios' }).click()
  expect((await pedido).postDataJSON()).toMatchObject({ p_titulo: 'Probar el sonido', p_prioridad: 'baja' })
})

test('el filtro elegido se mantiene al buscar y avisa si nada coincide (H-55.c)', async ({ page }) => {
  await entrarComo(page, 'admin')
  const vencidas = page.getByRole('group', { name: 'Filtrar por estado' }).getByRole('button', { name: /Vencidas/ })
  await vencidas.click()
  await page.getByRole('searchbox', { name: 'Buscar tareas' }).fill('sonido')
  await expect(page.getByText('Nada coincide con «sonido»')).toBeVisible()
  await expect(vencidas).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('0 resultados')).toBeVisible()
  await page.getByRole('searchbox', { name: 'Buscar tareas' }).fill('sillas')
  await expect(page.locator('main [id^="tarjeta-"]')).toHaveCount(1)
})

test('el detalle de una tarea en un lugar ubicado ofrece cómo llegar (H-57.a)', async ({ page }) => {
  await entrarComo(page, 'staff')
  await page.locator('main .lista .tarjeta').filter({ hasText: 'Revisar sillas' }).click()
  const grupo = page.getByRole('group', { name: 'Cómo llegar a Casa Blanca' })
  await expect(grupo.getByRole('link', { name: /Waze/ })).toHaveAttribute('href', /ll=-0\.19677%2C-78\.43511/)
})
