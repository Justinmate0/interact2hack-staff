import { expect, test } from '@playwright/test'
import { ADMIN, entrarComo, STAFF, SUPABASE } from './sesion-simulada'

// Spec 18 (H-60, H-61): reportar un problema. Sesión y datos simulados.
const aviso = (p: Partial<Record<string, unknown>> = {}) => ({
  id: 'r1', tarea_id: 't3', autor_id: STAFF, texto: 'Falta un cable HDMI', creado_en: new Date(Date.now() - 600000).toISOString(),
  visto_por: null, visto_en: null, ...p,
})

test('el staff reporta un problema y se manda el texto limpio (H-60.a)', async ({ page }) => {
  await entrarComo(page, 'staff')
  await page.locator('main .lista .tarjeta').filter({ hasText: 'Armar la mesa de registro' }).click()
  await page.getByRole('button', { name: 'Reportar un problema' }).click()
  const hoja = page.getByRole('dialog', { name: 'Reportar un problema' })
  await hoja.getByRole('button', { name: 'Enviar aviso' }).click()
  await expect(hoja.getByText('Escribe qué pasó.')).toBeVisible()
  await hoja.getByLabel('Qué pasó').fill('  Falta   un cable  ')
  await expect(hoja.getByText('14 de 300')).toBeVisible()
  const pedido = page.waitForRequest((r) => r.url() === `${SUPABASE}/rest/v1/rpc/reportar_problema`)
  await hoja.getByRole('button', { name: 'Enviar aviso' }).click()
  expect((await pedido).postDataJSON()).toEqual({ p_tarea: 't3', p_texto: 'Falta un cable' })
})

test('sin conexión no se puede reportar y lo dice (H-60.b)', async ({ page, context }) => {
  await entrarComo(page, 'staff')
  await page.locator('main .lista .tarjeta').filter({ hasText: 'Armar la mesa de registro' }).click()
  await context.setOffline(true)
  await expect(page.getByRole('button', { name: 'Reportar un problema' })).toBeDisabled()
  await expect(page.getByText('Para reportar un problema necesitas conexión.')).toBeVisible()
})

test('el staff ve su aviso y si ya lo vieron (H-60.c)', async ({ page }) => {
  await entrarComo(page, 'staff', { extra: { reportes: [aviso(), aviso({ id: 'r2', texto: 'Ya llegó el cable', visto_por: ADMIN, visto_en: new Date().toISOString() })] } })
  await page.locator('main .lista .tarjeta').filter({ hasText: 'Armar la mesa de registro' }).click()
  const lista = page.getByRole('region', { name: 'Tus avisos' })
  await expect(lista.getByText('«Falta un cable HDMI»')).toBeVisible()
  await expect(lista.getByText('Todavía sin ver')).toBeVisible()
  await expect(lista.getByText('Visto por un administrador')).toBeVisible()
})

test('el administrador ve «Con problema», el aviso en atención y lo marca visto (H-61)', async ({ page }) => {
  await entrarComo(page, 'admin', { extra: { reportes: [aviso()] } })
  const tarjeta = page.locator('main [id^="tarjeta-"]').filter({ hasText: 'Armar la mesa de registro' })
  await expect(tarjeta.getByText('Con problema')).toBeVisible()
  await expect(page.getByText(/Ana reportó un problema: «Falta un cable HDMI»/)).toBeVisible()
  await tarjeta.click()
  const detalle = page.getByRole('dialog', { name: 'Detalle de la tarea' })
  await expect(detalle.getByRole('region', { name: 'Problemas reportados' }).getByText('Ana')).toBeVisible()
  const pedido = page.waitForRequest((r) => r.url() === `${SUPABASE}/rest/v1/rpc/marcar_reporte_visto`)
  await detalle.getByRole('button', { name: 'Marcar como visto' }).click()
  expect((await pedido).postDataJSON()).toEqual({ p_reporte: 'r1' })
})
