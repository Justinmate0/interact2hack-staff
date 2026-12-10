import { describe, expect, it } from 'vitest'
import { debeOcultar, UMBRAL_PX, ZONA_INICIO_PX, type EstadoBarra } from './navegacion'

const visible = (ancla: number): EstadoBarra => ({ oculta: false, ancla })

describe('debeOcultar (H-33.b)', () => {
  it('se esconde al bajar más del umbral', () => {
    expect(debeOcultar(visible(200), 200 + UMBRAL_PX + 1).oculta).toBe(true)
  })
  it('no se esconde por un temblor menor al umbral', () => {
    expect(debeOcultar(visible(200), 200 + UMBRAL_PX).oculta).toBe(false)
  })
  it('vuelve apenas se sube', () => {
    expect(debeOcultar({ oculta: true, ancla: 500 }, 499).oculta).toBe(false)
  })
  it('cerca del inicio siempre se ve', () => {
    expect(debeOcultar({ oculta: true, ancla: 500 }, ZONA_INICIO_PX).oculta).toBe(false)
  })
  it('con el foco en la barra o movimiento reducido nunca se esconde', () => {
    expect(debeOcultar(visible(200), 900, true).oculta).toBe(false)
  })
  it('una vez escondida, seguir bajando la deja escondida', () => {
    const e = debeOcultar(visible(200), 300)
    expect(debeOcultar(e, 400).oculta).toBe(true)
  })
})
