import { useEffect, useState } from 'react'
import { IconoCirculo } from './iconos'
import { ms } from './movimiento'

export interface AvisoFlotante { id: number; texto: string; tipo: 'exito' | 'error' }

// Aviso superior que baja, se queda --tiempo-aviso y se va solo (DESIGN.md §7.12).
export function AvisoSuperior({ aviso, onIr }: { aviso: AvisoFlotante; onIr: () => void }) {
  const [saliendo, setSaliendo] = useState(false)
  useEffect(() => {
    setSaliendo(false)
    const a = setTimeout(() => setSaliendo(true), ms('--tiempo-aviso'))
    return () => clearTimeout(a)
  }, [aviso.id])
  useEffect(() => {
    if (!saliendo) return
    const b = setTimeout(onIr, ms('--duracion-salida'))
    return () => clearTimeout(b)
  }, [saliendo, onIr])
  return (
    <div className="capa-aviso-superior">
      <button key={aviso.id} className={`aviso-superior ${aviso.tipo} ${saliendo ? 'saliendo' : ''}`} role="status" onClick={() => setSaliendo(true)}>
        <IconoCirculo tipo={aviso.tipo} />
        {aviso.texto}
      </button>
    </div>
  )
}
