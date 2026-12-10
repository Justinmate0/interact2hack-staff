import { expect, test } from '@playwright/test'
import { entrarComo, SUPABASE } from './sesion-simulada'

// Spec 15 (H-52, H-53): ficha del lugar con referencia y bienvenida sin espacio muerto.

async function abrirLugar(page: import('@playwright/test').Page, nombre: string) {
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('button', { name: /Mapa/ }).click()
  await page.getByRole('radio', { name: 'Lista' }).check({ force: true })
  await page.locator('.zona-celda').filter({ hasText: nombre }).getByRole('button').first().click()
  return page.getByRole('dialog', { name: nombre })
}

test('la ficha muestra la referencia y el admin la cambia (H-52.a, H-52.b)', async ({ page }) => {
  await entrarComo(page, 'admin')
  const ficha = await abrirLugar(page, 'Casa Blanca')
  await expect(ficha.getByText('Teatro junto a la plaza de la entrada')).toBeVisible()
  await ficha.getByRole('button', { name: 'Editar referencia' }).click()
  await ficha.getByLabel('Referencia para llegar').fill('Frente a la pagoda')
  const pedido = page.waitForRequest((r) => r.url() === `${SUPABASE}/rest/v1/rpc/describir_lugar`)
  await ficha.getByRole('button', { name: 'Guardar referencia' }).click()
  expect((await pedido).postDataJSON()).toEqual({ p_lugar: 'Casa Blanca', p_referencia: 'Frente a la pagoda' })
  await expect(ficha.getByLabel('Referencia para llegar')).toHaveCount(0) // se cierra el campo al guardar
})

test('sin referencia lo dice y ofrece agregarla (H-52.c)', async ({ page }) => {
  await entrarComo(page, 'admin')
  const ficha = await abrirLugar(page, 'Salón Azul')
  await expect(ficha.getByText('Todavía no tiene referencia')).toBeVisible()
  await expect(ficha.getByRole('button', { name: 'Agregar referencia' })).toBeVisible()
})

test('el detalle de la tarea muestra la referencia del lugar (H-52.d)', async ({ page }) => {
  await entrarComo(page, 'staff')
  await page.getByText('Revisar sillas').first().click()
  await expect(page.getByRole('dialog', { name: 'Detalle de la tarea' }).getByText('Teatro junto a la plaza de la entrada')).toBeVisible()
})

test('la bienvenida no deja un hueco de más de un tercio de la pantalla (H-53.a)', async ({ page }) => {
  await page.goto('/')
  await page.locator('.arranque').click()
  const boton = page.getByRole('button', { name: 'Iniciar sesión' })
  await expect(boton).toBeVisible()
  await page.waitForTimeout(1500)
  const hueco = await page.evaluate(() => {
    const raiz = document.querySelector('.bienvenida') as HTMLElement
    const hijos = [...raiz.querySelectorAll<HTMLElement>(':scope > *')].map((e) => [e.offsetTop, e.offsetTop + e.offsetHeight]).sort((a, b) => a[0] - b[0])
    let mayor = 0
    for (let i = 1; i < hijos.length; i++) mayor = Math.max(mayor, hijos[i][0] - hijos[i - 1][1])
    return { mayor, alto: window.innerHeight }
  })
  expect(hueco.mayor).toBeLessThan(hueco.alto / 3)
  await expect(page.locator('.bienvenida-beneficios li')).toHaveCount(3)
})
