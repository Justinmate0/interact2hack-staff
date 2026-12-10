import { useLayoutEffect, useRef, type PointerEvent as EventoPuntero, type ReactNode } from 'react'
import { m } from 'motion/react'
import { curva, ms, saltoDeLaApp } from '../componentes/movimiento'
import { BarraInferior, type Destino } from '../componentes/BarraInferior'
import { AvisosSuperiores, Franja, ProveedorFranja, useFranja, type Comun } from './comunes'
import type { Tarea } from '../dominio/tareas'

// Estructura común: franja arriba, contenido y barra de navegación.
// En celular la barra flota abajo; en escritorio es un menú lateral (DESIGN.md §6).
export function Marco({ c, destinos, actual, onElegir, onCrear, tareasStaff, onPorVencer, sinCompactar, children, encima }: {
  c: Comun
  destinos: Destino[]
  actual: string
  onElegir: (id: string) => void
  onCrear?: () => void
  tareasStaff?: Tarea[]
  onPorVencer?: () => void
  sinCompactar?: boolean
  children: ReactNode
  encima?: ReactNode
}) {
  const franja = useFranja()
  // H-33.c y H-33.d: tocar el destino activo sube al inicio; al volver a un destino se recupera su altura.
  const alturas = useRef<Record<string, number>>({})
  const elegir = (p: string) => {
    if (p === actual) {
      onElegir(p)
      window.scrollTo({ top: 0, behavior: ms('--duracion-hoja') > 0 ? 'smooth' : 'auto' })
      return
    }
    alturas.current[actual] = window.scrollY
    onElegir(p)
  }
  useLayoutEffect(() => { saltoDeLaApp(); window.scrollTo({ top: alturas.current[actual] ?? 0 }) }, [actual])
  return (
    <ProveedorFranja value={franja.set}>
      <div className="app">
        <Franja titulo={franja.titulo} compacto={franja.fuera && !sinCompactar} nombre={c.usuario.nombre} />
        <main className="contenido">
          <AvisosSuperiores c={c} tareasStaff={tareasStaff} onPorVencer={onPorVencer} />
          <m.div key={actual} className="vista" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: ms('--duracion-hoja') / 1000, ease: curva() }}>{children}</m.div>
        </main>
        {encima}
        <BarraInferior actual={actual} destinos={destinos} onCrear={onCrear}
          onElegir={elegir} />
      </div>
    </ProveedorFranja>
  )
}

// Detalle que entra desde la derecha y vuelve deslizando desde el borde izquierdo (§5.5).
export function PantallaPush({ saliendo, onVolver, children }: { saliendo: boolean; onVolver: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const gesto = useRef<{ x0: number; dx: number } | null>(null)
  const bajar = (e: EventoPuntero) => {
    if (e.clientX - (ref.current?.getBoundingClientRect().left ?? 0) > 28) return
    gesto.current = { x0: e.clientX, dx: 0 }
    ref.current?.setPointerCapture(e.pointerId)
    ref.current?.classList.add('arrastrando')
  }
  const mover = (e: EventoPuntero) => {
    const g = gesto.current
    if (!g || !ref.current) return
    g.dx = Math.max(0, e.clientX - g.x0)
    ref.current.style.transform = `translateX(${g.dx}px)`
  }
  const soltar = () => {
    const g = gesto.current, el = ref.current
    gesto.current = null
    if (!g || !el) return
    el.classList.remove('arrastrando')
    if (g.dx > el.offsetWidth * 0.3) onVolver()
    else el.style.transform = ''
  }
  return (
    <>
      {/* H-43.b: en escritorio y tablet horizontal oscurece la lista; tocarlo cierra el panel. */}
      <div className={`fondo-push ${saliendo ? 'saliendo' : ''}`} onClick={onVolver} aria-hidden="true" />
      <div ref={ref} className={`pantalla-push ${saliendo ? 'saliendo' : ''}`}
        onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}>
        {children}
      </div>
    </>
  )
}
