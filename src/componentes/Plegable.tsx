import { useEffect, useState, type ReactNode } from 'react'
import { IconoCirculo } from './iconos'
import { ms } from './movimiento'

// Grupo plegable del tablero (DESIGN.md §7.13).
export function Plegable({ id, titulo, cuenta, abierto, onCambiar, children }: {
  id: string; titulo: string; cuenta: number; abierto: boolean; onCambiar: (a: boolean) => void; children: ReactNode
}) {
  const [visible, setVisible] = useState(abierto)
  const [cerrando, setCerrando] = useState(false)
  useEffect(() => {
    if (abierto) { setVisible(true); setCerrando(false); return }
    if (!visible) return
    setCerrando(true)
    const t = setTimeout(() => { setVisible(false); setCerrando(false) }, ms('--duracion-salida'))
    return () => clearTimeout(t)
  }, [abierto])
  return (
    <section className="grupo" id={id} aria-labelledby={`${id}-t`}>
      <h2 className="grupo-titulo">
        <button id={`${id}-t`} aria-expanded={abierto} aria-controls={`${id}-c`} onClick={() => onCambiar(!abierto)}>
          {titulo} <span className="cuenta">{cuenta}</span>
          <IconoCirculo tipo="plegar" clase={`plegar ${abierto ? 'abierto' : ''}`} />
        </button>
      </h2>
      <div id={`${id}-c`} className={`grupo-contenido ${cerrando ? 'cerrando' : ''}`} hidden={!visible}>
        {children}
      </div>
    </section>
  )
}
