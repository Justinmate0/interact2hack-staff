import type { CSSProperties, ReactNode } from 'react'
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

export function TarjetaTarea({ t, ahora, onAbrir, extra, clase = '', estilo }: {
  t: Tarea; ahora: number; onAbrir: () => void; extra?: ReactNode; clase?: string; estilo?: CSSProperties
}) {
  const e = estadoDe(t, ahora)
  return (
    <button className={`tarjeta presionable entra ${e === 'vencida' ? 'vencida' : ''} ${clase}`} style={estilo} onClick={onAbrir}>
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
