import { useId } from 'react'
import { IconoCirculo } from './iconos'

// H-55: buscador de tareas. Filtra mientras se escribe; el botón borra la búsqueda.
export function Buscador({ valor, onCambiar, resultados, placeholder = 'Buscar por tarea, lugar o persona' }: {
  valor: string; onCambiar: (v: string) => void; resultados: number; placeholder?: string
}) {
  const id = useId()
  const hay = valor.trim().length > 0
  return (
    <div className="buscador" role="search">
      <label htmlFor={id} className="solo-lector">Buscar tareas</label>
      <IconoCirculo tipo="buscar" clase="buscador-icono" />
      <input id={id} type="search" value={valor} placeholder={placeholder} autoComplete="off" enterKeyHint="search"
        onChange={(e) => onCambiar(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape' && hay) { e.stopPropagation(); onCambiar('') } }} />
      {hay && (
        <button type="button" className="buscador-borrar presionable" aria-label="Borrar búsqueda" onClick={() => onCambiar('')}>
          <IconoCirculo tipo="cerrar" />
        </button>
      )}
      <p className="buscador-cuenta suave" role="status">{hay ? (resultados === 1 ? '1 resultado' : `${resultados} resultados`) : ''}</p>
    </div>
  )
}

export function SinResultados({ texto }: { texto: string }) {
  return <p className="sin-resultados suave"><IconoCirculo tipo="buscar" /> Nada coincide con «{texto.trim()}». Prueba con otra palabra.</p>
}
