import { useRef, type CSSProperties } from 'react'
import { IconoCirculo, type Icono } from './iconos'
import { useBarraOculta } from './movimiento'

export interface Destino {
  id: string
  nombre: string
  icono: Icono
  contador?: number
  tipoContador?: 'normal' | 'alerta'
  textoContador?: string
}

// Barra inferior flotante tipo píldora (DESIGN.md §7.10). La píldora lima se desliza al destino activo.
// En escritorio la misma barra se vuelve menú lateral (§6). Spec 10: icono relleno en el activo y se esconde al bajar.
export function BarraInferior({ destinos, actual, onElegir, onCrear }: {
  destinos: Destino[]
  actual: string
  onElegir: (id: string) => void
  onCrear?: () => void
}) {
  const i = Math.max(0, destinos.findIndex((d) => d.id === actual))
  const ref = useRef<HTMLDivElement>(null)
  const oculta = useBarraOculta(ref)
  return (
    <div ref={ref} className={`barra-inferior ${oculta ? 'oculta' : ''}`}>
      <nav aria-label="Principal" className="barra-pildora" data-recorrido="barra" style={{ '--n': destinos.length, '--pos': i } as CSSProperties}>
        <span className="barra-activo" aria-hidden="true" />
        {destinos.map((d) => (
          <button key={d.id} className="barra-destino" aria-current={actual === d.id ? 'page' : undefined} onClick={() => onElegir(d.id)}>
            <span className="barra-icono">
              <IconoCirculo tipo={d.icono} relleno={actual === d.id} />
              {!!d.contador && <span className={`contador ${d.tipoContador === 'alerta' ? 'alerta' : ''}`} aria-hidden="true">{d.contador}</span>}
            </span>
            {d.nombre}
            {!!d.contador && <span className="solo-lector">, {d.contador} {d.textoContador}</span>}
          </button>
        ))}
      </nav>
      {onCrear && (
        <button className="boton-crear" onClick={onCrear} data-recorrido="crear">
          <IconoCirculo tipo="crear" />
          <span className="texto-crear">Crear tarea</span>
        </button>
      )}
    </div>
  )
}
