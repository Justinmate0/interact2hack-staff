import { useEffect, useRef, type ReactNode } from 'react'
import { estadoDe, type Estado, type Tarea } from '../dominio/tareas'
import { IconoCirculo, type Icono } from './iconos'

const NOMBRES: Record<Estado, string> = {
  noAsignado: 'No asignado',
  pendiente: 'Pendiente',
  enEjecucion: 'En ejecución',
  completada: 'Completada',
  vencida: 'Vencida',
}
export const nombreEstado = (e: Estado) => NOMBRES[e]

export function Insignia({ estado }: { estado: Estado }) {
  return (
    <span className={`insignia e-${estado}`}>
      <IconoCirculo tipo={estado} />
      {NOMBRES[estado]}
    </span>
  )
}

export function Marca({ tipo }: { tipo: 'urgente' | 'sinResponsables' }) {
  return (
    <span className={`insignia ${tipo === 'urgente' ? 'marca-urgente' : 'marca-sinresp'}`}>
      <IconoCirculo tipo={tipo} />
      {tipo === 'urgente' ? 'Urgente' : 'Sin responsables'}
    </span>
  )
}

export function Aviso({ tipo, icono, children }: { tipo: 'por-vencer' | 'sin-conexion' | 'atencion' | 'exito' | 'error'; icono: Icono; children: ReactNode }) {
  return (
    <div className={`aviso ${tipo}`} role={tipo === 'error' || tipo === 'sin-conexion' ? 'alert' : 'status'}>
      <IconoCirculo tipo={icono} />
      <div>{children}</div>
    </div>
  )
}

export const formatoHora = (iso: string) =>
  new Date(iso).toLocaleString('es-EC', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

// Ventana de confirmación (DESIGN.md §7.7): atrapa el foco, se cierra con Esc.
export function Ventana({ titulo, texto, si, no, onSi, onNo }: { titulo: string; texto: string; si: string; no: string; onSi: () => void; onNo: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLButtonElement>('button')?.focus()
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onNo()
      if (e.key === 'Tab' && ref.current) {
        const b = ref.current.querySelectorAll<HTMLButtonElement>('button')
        const primero = b[0], ultimo = b[b.length - 1]
        if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus() }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus() }
      }
    }
    document.addEventListener('keydown', tecla)
    return () => { document.removeEventListener('keydown', tecla); previo?.focus() }
  }, [onNo])
  return (
    <div className="fondo-ventana">
      <div className="ventana" role="dialog" aria-modal="true" aria-labelledby="vt" ref={ref}>
        <h2 id="vt">{titulo}</h2>
        <p>{texto}</p>
        <button className="boton primario" onClick={onSi}>{si}</button>
        <button className="boton secundario" onClick={onNo}>{no}</button>
      </div>
    </div>
  )
}

export function TarjetaTarea({ t, ahora, onAbrir, extra }: { t: Tarea; ahora: number; onAbrir: () => void; extra?: ReactNode }) {
  const e = estadoDe(t, ahora)
  return (
    <button className={`tarjeta ${e === 'vencida' ? 'vencida' : ''}`} onClick={onAbrir}>
      <div className="fila">
        <Insignia estado={e} />
        {t.urgente && <Marca tipo="urgente" />}
        {e === 'vencida' && t.responsables.length === 0 && <Marca tipo="sinResponsables" />}
      </div>
      <h2>{t.titulo}</h2>
      <p className="suave">{t.lugar} · {formatoHora(t.vence)}</p>
      {extra}
    </button>
  )
}
