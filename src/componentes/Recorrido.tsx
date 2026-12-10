import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ms, px } from './movimiento'

export interface PasoRecorrido { objetivo: string; titulo: string; texto: string }

type Caja = { top: number; left: number; width: number; height: number }
const buscar = (objetivo: string) => document.querySelector<HTMLElement>(`[data-recorrido="${objetivo}"]`)

// H-51: recorrido guiado. Oscurece la pantalla, alumbra una parte (data-recorrido) y la explica en una tarjeta.
// Los pasos cuya parte no está en pantalla se saltan. Escape o «Saltar» lo cierran.
export function Recorrido({ pasos, onFin }: { pasos: PasoRecorrido[]; onFin: () => void }) {
  // Se buscan las partes ya montadas, después de la animación de entrada de la pantalla.
  const [lista, setLista] = useState<PasoRecorrido[] | null>(null)
  useEffect(() => {
    const id = setTimeout(() => setLista(pasos.filter((p) => buscar(p.objetivo))), ms('--duracion-hoja'))
    return () => clearTimeout(id)
  }, [pasos])
  const [i, setI] = useState(0)
  const [caja, setCaja] = useState<Caja | null>(null)
  const tarjeta = useRef<HTMLDivElement>(null)
  const [altoTarjeta, setAltoTarjeta] = useState(0)
  const paso = lista?.[i]
  const ultimo = !!lista && i === lista.length - 1

  useEffect(() => { if (lista && lista.length === 0) onFin() }, [lista, onFin])

  // Lleva la parte a la vista y sigue su posición mientras se desplaza o cambia el tamaño.
  useLayoutEffect(() => {
    if (!paso) return
    const el = buscar(paso.objetivo)
    if (!el) return
    const fija = getComputedStyle(el.closest('.barra-inferior') ?? el).position === 'fixed'
    if (fija) window.scrollTo({ top: 0, behavior: 'auto' }) // la barra se esconde al bajar: arriba siempre se ve
    else el.scrollIntoView({ block: 'center', behavior: ms('--duracion-hoja') ? 'smooth' : 'auto' })
    let marco = 0
    const medir = () => {
      const r = el.getBoundingClientRect()
      const m = px('--margen-foco-recorrido')
      const n = { top: r.top - m, left: r.left - m, width: r.width + m * 2, height: r.height + m * 2 }
      setCaja((a) => (a && a.top === n.top && a.left === n.left && a.width === n.width && a.height === n.height ? a : n))
      marco = requestAnimationFrame(medir)
    }
    medir()
    return () => cancelAnimationFrame(marco)
  }, [paso])

  useLayoutEffect(() => { setAltoTarjeta(tarjeta.current?.offsetHeight ?? 0) }, [i, caja?.height])

  // El foco entra a la tarjeta; Tab no se sale y Escape cierra (H-51.c, H-51.d).
  const abierto = !!paso
  useEffect(() => {
    if (!abierto) return
    const previo = document.activeElement as HTMLElement | null
    tarjeta.current?.focus({ preventScroll: true })
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onFin() }
      if (e.key === 'Tab' && tarjeta.current) {
        const l = Array.from(tarjeta.current.querySelectorAll<HTMLElement>('button'))
        if (!l.length) return
        const dentro = tarjeta.current.contains(document.activeElement)
        if (!dentro || (!e.shiftKey && document.activeElement === l[l.length - 1])) { e.preventDefault(); l[0].focus() }
        else if (e.shiftKey && document.activeElement === l[0]) { e.preventDefault(); l[l.length - 1].focus() }
      }
    }
    document.addEventListener('keydown', tecla)
    return () => { document.removeEventListener('keydown', tecla); if (previo?.isConnected) previo.focus({ preventScroll: true }) }
  }, [onFin, abierto])

  if (!paso || !lista) return null
  // La tarjeta va debajo de la parte si cabe; si no, encima.
  const borde = px('--espacio-4')
  const alto = window.innerHeight
  let top = borde
  if (caja) {
    const abajo = caja.top + caja.height + borde
    top = abajo + altoTarjeta <= alto - borde ? abajo : Math.max(borde, caja.top - borde - altoTarjeta)
  }
  return createPortal(
    <div className="recorrido">
      <div className="recorrido-bloqueo" aria-hidden="true" />
      {caja && <div key={i} className="recorrido-foco" aria-hidden="true" style={{ top: caja.top, left: caja.left, width: caja.width, height: caja.height }} />}
      <div ref={tarjeta} className="recorrido-tarjeta" role="dialog" aria-modal="true" aria-label="Recorrido de la app" tabIndex={-1}
        style={{ top }} aria-describedby="recorrido-texto">
        <p className="recorrido-cuenta">Paso {i + 1} de {lista.length}</p>
        <h2 key={`t${i}`} className="recorrido-titulo">{paso.titulo}</h2>
        <p key={`p${i}`} id="recorrido-texto" className="recorrido-texto" aria-live="polite">{paso.texto}</p>
        <div className="recorrido-puntos" aria-hidden="true">
          {lista.map((_, k) => <span key={k} className={k === i ? 'activo' : ''} />)}
        </div>
        <div className="recorrido-botones">
          <button className="boton secundario chico presionable" onClick={onFin}>{ultimo ? 'Cerrar' : 'Saltar'}</button>
          {i > 0 && <button className="boton secundario chico presionable" onClick={() => setI(i - 1)}>Atrás</button>}
          <button className="boton primario chico presionable" onClick={() => (ultimo ? onFin() : setI(i + 1))}>{ultimo ? 'Listo' : 'Siguiente'}</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
