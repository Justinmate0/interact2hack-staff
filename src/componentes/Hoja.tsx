import { useCallback, useEffect, useId, useRef, useState, type PointerEvent as EventoPuntero, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IconoCirculo } from './iconos'
import { ms } from './movimiento'

// Hoja que sube desde abajo (DESIGN.md §7.11). Se cierra con la X, Esc, tocando
// el fondo o arrastrándola hacia abajo; atrapa el foco y lo devuelve al cerrarse.
export function Hoja({ titulo, onCerrar, children }: {
  titulo: string
  onCerrar: () => void
  children: ReactNode | ((cerrar: (despues?: () => void) => void) => ReactNode)
}) {
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)
  const [saliendo, setSaliendo] = useState(false)
  const arrastre = useRef<{ y0: number; t0: number; dy: number } | null>(null)
  const cerrado = useRef(false)
  const alCerrar = useRef(onCerrar)
  alCerrar.current = onCerrar

  const cerrar = useCallback((despues?: () => void) => {
    if (cerrado.current) return
    cerrado.current = true
    setSaliendo(true)
    setTimeout(() => { alCerrar.current(); despues?.() }, ms('--duracion-salida'))
  }, [])

  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null
    const desborde = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const enfocables = () => Array.from(panel.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select, textarea, a[href]') ?? [])
    const primero = enfocables().find((e) => !e.classList.contains('hoja-cerrar')) ?? enfocables()[0]
    primero?.focus({ preventScroll: true })
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); cerrar() }
      if (e.key === 'Tab') {
        const l = enfocables()
        if (!l.length) return
        if (e.shiftKey && document.activeElement === l[0]) { e.preventDefault(); l[l.length - 1].focus() }
        else if (!e.shiftKey && document.activeElement === l[l.length - 1]) { e.preventDefault(); l[0].focus() }
      }
    }
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('keydown', tecla)
      document.body.style.overflow = desborde
      previo?.focus({ preventScroll: true })
    }
  }, [cerrar])

  // Arrastrar desde el asa o el encabezado: sigue al dedo y se cierra al soltar más del 25 % abajo.
  const bajar = (e: EventoPuntero) => {
    if ((e.target as HTMLElement).closest('button')) return
    arrastre.current = { y0: e.clientY, t0: performance.now(), dy: 0 }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    panel.current?.classList.add('arrastrando')
  }
  const mover = (e: EventoPuntero) => {
    const a = arrastre.current
    if (!a || !panel.current) return
    a.dy = Math.max(0, e.clientY - a.y0)
    panel.current.style.transform = `translateY(${a.dy}px)`
  }
  const soltar = () => {
    const a = arrastre.current
    const el = panel.current
    arrastre.current = null
    if (!a || !el) return
    el.classList.remove('arrastrando')
    const velocidad = a.dy / Math.max(1, performance.now() - a.t0)
    if (a.dy > el.offsetHeight * 0.25 || (a.dy > 40 && velocidad > 0.6)) cerrar()
    else el.style.transform = ''
  }

  return createPortal(
    <div className={`capa-hoja ${saliendo ? 'saliendo' : ''}`}>
      <div className="fondo-hoja" onClick={() => cerrar()} aria-hidden="true" />
      <div className="hoja" role="dialog" aria-modal="true" aria-labelledby={id} ref={panel}>
        <div className="hoja-cabeza" onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}>
          <span className="asa" aria-hidden="true" />
          <h2 id={id}>{titulo}</h2>
          <button className="hoja-cerrar" aria-label="Cerrar" onClick={() => cerrar()}><IconoCirculo tipo="cerrar" /></button>
        </div>
        <div className="hoja-cuerpo">{typeof children === 'function' ? children(cerrar) : children}</div>
      </div>
    </div>,
    document.body,
  )
}
