import { expect, test } from '@playwright/test'
import { entrarComo } from './sesion-simulada'

// Spec 14 (H-48 a H-51): interfaz limpia, filtros por estado y recorrido guiado. Sesión y datos simulados.
const barra = (page: import('@playwright/test').Page) => page.getByRole('navigation', { name: 'Principal' })

test('ninguna pestaña muestra «Por confirmar» ni códigos internos (H-48.a)', async ({ page }) => {
  await entrarComo(page, 'admin')
  for (const p of ['Tablero', 'Mapa', 'Equipo', 'Perfil']) {
    await barra(page).getByRole('button', { name: new RegExp(p) }).click()
    await page.waitForTimeout(300)
    const texto = await page.locator('main').innerText()
    expect(texto, p).not.toContain('Por confirmar')
    expect(texto, p).not.toMatch(/\((R|S-)\d+\)/)
  }
})

test('tocar un estado deja solo esas tareas y «Mostrar todas» vuelve (H-49)', async ({ page }) => {
  await entrarComo(page, 'admin')
  const filtros = page.getByRole('group', { name: 'Filtrar por estado' })
  await filtros.getByRole('button', { name: /Pendientes/ }).click()
  await expect(filtros.getByRole('button', { name: /Pendientes/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('main [id^="tarjeta-"]')).toHaveCount(1)
  await expect(page.getByText('Probar el sonido')).toBeVisible()
  await filtros.getByRole('button', { name: 'Mostrar todas' }).click()
  await expect(page.locator('main [id^="tarjeta-"]')).toHaveCount(3)
  await expect(page.locator('main .grupo button[aria-expanded]')).toHaveCount(0)
})

test('los filtros del staff llevan el icono del estado (H-50.a)', async ({ page }) => {
  await entrarComo(page, 'staff')
  const filtros = page.getByRole('group', { name: 'Filtrar mis tareas' })
  await expect(filtros.getByRole('button', { name: /Mostrar todas/ })).toBeVisible()
  await expect(filtros.getByRole('button', { name: /Pendientes/ }).locator('svg')).toHaveCount(1)
})

test('recorrido de primera vez: Siguiente, Escape y no vuelve a salir (H-51)', async ({ page }) => {
  await entrarComo(page, 'staff', { recorrido: true })
  const tarjeta = page.getByRole('dialog', { name: /Recorrido/ })
  await expect(tarjeta).toBeVisible()
  await expect(tarjeta).toContainText('Paso 1 de')
  await expect(tarjeta).toBeFocused()
  await tarjeta.getByRole('button', { name: 'Siguiente' }).click()
  await expect(tarjeta).toContainText('Paso 2 de')
  await page.keyboard.press('Escape')
  await expect(tarjeta).toHaveCount(0)
  await page.reload()
  await page.locator('.arranque').click()
  await expect(barra(page)).toBeVisible()
  await expect(page.getByRole('dialog', { name: /Recorrido/ })).toHaveCount(0)
})

test('«Saltar» cierra el recorrido del administrador (H-51.c)', async ({ page }) => {
  await entrarComo(page, 'admin', { recorrido: true })
  const tarjeta = page.getByRole('dialog', { name: /Recorrido/ })
  await tarjeta.getByRole('button', { name: 'Saltar' }).click()
  await expect(tarjeta).toHaveCount(0)
})
