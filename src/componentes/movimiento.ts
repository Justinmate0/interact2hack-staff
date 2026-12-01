import { useEffect, useRef, useState, type CSSProperties } from 'react'

// Lee un token de duración de DESIGN.md §5.5 (ya vale 0 con movimiento reducido).
export function ms(token: string): number {
  if (typeof window === 'undefined') return 0
  const v = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  const n = parseFloat(v)
  if (Number.isNaN(n)) return 0
  return v.endsWith('ms') ? n : n * 1000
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
