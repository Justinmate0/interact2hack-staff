import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { debeOcultar, type EstadoBarra } from '../dominio/navegacion'

// Lee un token de duración de DESIGN.md §5.5 (ya vale 0 con movimiento reducido).
export function ms(token: string): number {
  if (typeof window === 'undefined') return 0
  const v = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  const n = parseFloat(v)
  if (Number.isNaN(n)) return 0
  return v.endsWith('ms') ? n : n * 1000
}

// La curva --curva como arreglo para Motion (DESIGN §5.5).
export function curva(): [number, number, number, number] {
  const v = typeof window === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue('--curva')
  const n = (v.match(/-?[\d.]+/g) ?? []).map(Number)
  return n.length === 4 ? [n[0], n[1], n[2], n[3]] : [0.16, 1, 0.3, 1]
}

// Un token en píxeles como número (por ejemplo --desenfoque-inicio).
export function px(token: string): number {
  if (typeof window === 'undefined') return 0
  const n = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token))
  return Number.isNaN(n) ? 0 : n
}

// Cifras del tablero: cuentan desde 0 hasta su valor la primera vez (§5.5).
export function useCuenta(valor: number): number {
  const [n, setN] = useState(() => (ms('--duracion-hoja') === 0 ? valor : 0))
  const primera = useRef(true)
  useEffect(() => {
    const dur = ms('--duracion-hoja')
    if (!primera.current || dur === 0) { setN(valor); return }
    primera.current = false
    let marco = 0
    const inicio = performance.now()
    const paso = (t: number) => {
      const avance = Math.min(1, (t - inicio) / dur)
      setN(Math.round(valor * (1 - Math.pow(1 - avance, 3))))
      if (avance < 1) marco = requestAnimationFrame(paso)
    }
    marco = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(marco)
  }, [valor])
  return n
}

// Encabezado que se compacta (§7.15): avisa cuando el título salió de la vista.
export function useFueraDeVista<T extends HTMLElement>(clave: unknown = null) {
  const ref = useRef<T>(null)
  const [fuera, setFuera] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver(([e]) => setFuera(!e.isIntersecting), { rootMargin: '-56px 0px 0px 0px' })
    obs.observe(el)
    return () => { obs.disconnect(); setFuera(false) }
  }, [clave])
  return [ref, fuera] as const
}

// Retraso escalonado para la tarjeta número i de una lista (§5.5).
export const escalon = (i: number) => ({ '--i': Math.min(i, 8) }) as CSSProperties

// Un salto de altura hecho por la app (volver a un destino) no cuenta como «bajar»: no esconde la barra.
let ignorarHasta = 0
export function saltoDeLaApp() { ignorarHasta = performance.now() + 150 }

// Spec 10 (H-33.b): la barra se esconde al bajar y vuelve al subir. Con movimiento reducido o con el foco
// de teclado dentro de la barra, nunca se esconde (H-33.e).
export function useBarraOculta(ref: RefObject<HTMLElement | null>): boolean {
  const [oculta, setOculta] = useState(false)
  // H-33.e: si se activa «reducir movimiento» con la app abierta, la barra deja de esconderse.
  const [reducido, setReducido] = useState(() => ms('--duracion-hoja') === 0)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const cambio = () => setReducido(mq.matches || ms('--duracion-hoja') === 0)
    mq.addEventListener('change', cambio)
    return () => mq.removeEventListener('change', cambio)
  }, [])
  useEffect(() => {
    if (reducido) { setOculta(false); return }
    const el = ref.current
    let estado: EstadoBarra = { oculta: false, ancla: window.scrollY }
    let marco = 0
    const revisar = () => {
      marco = 0
      const foco = !!el?.querySelector(':focus-visible')
      if (performance.now() < ignorarHasta) estado = { oculta: false, ancla: window.scrollY }
      else estado = debeOcultar(estado, window.scrollY, foco)
      setOculta(estado.oculta)
    }
    const alDesplazar = () => { if (!marco) marco = requestAnimationFrame(revisar) }
    window.addEventListener('scroll', alDesplazar, { passive: true })
    el?.addEventListener('focusin', revisar)
    return () => {
      window.removeEventListener('scroll', alDesplazar)
      el?.removeEventListener('focusin', revisar)
      cancelAnimationFrame(marco)
    }
  }, [ref, reducido])
  return oculta
}
