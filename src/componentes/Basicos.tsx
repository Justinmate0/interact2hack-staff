import type { CSSProperties, ReactNode } from 'react'
import { esAtrasada, estadoDe, type Estado, type Tarea } from '../dominio/tareas'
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

const MARCAS = {
  urgente: { clase: 'marca-urgente', texto: 'Urgente' },
  sinResponsables: { clase: 'marca-sinresp', texto: 'Sin responsables' },
  enEdicion: { clase: 'marca-edicion', texto: 'En edición' },
  atrasada: { clase: 'marca-atrasada', texto: 'Atrasada' }, // N-17
  reabierta: { clase: 'marca-reabierta', texto: 'Reabierta' }, // R30
  desactivado: { clase: 'marca-desactivado', texto: 'Desactivado' }, // N-19
  porVencer: { clase: 'marca-porvencer', texto: 'Por vencer' }, // R19, spec 11 (leyenda)
} as const

// R30: «Reabierta» o «Reabierta N veces» (DESIGN §7.3).
export const textoReabierta = (veces: number) => (veces > 1 ? `Reabierta ${veces} veces` : 'Reabierta')

export function Marca({ tipo, texto }: { tipo: keyof typeof MARCAS; texto?: string }) {
  return (
    <span className={`insignia ${MARCAS[tipo].clase}`}>
      <IconoCirculo tipo={tipo} />
      {texto ?? MARCAS[tipo].texto}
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
        {esAtrasada(t, ahora) && <Marca tipo="atrasada" />}
        {!!t.reabiertaVeces && <Marca tipo="reabierta" texto={textoReabierta(t.reabiertaVeces)} />}
      </div>
      <h2>{t.titulo}</h2>
      <p className="suave">{t.lugar} · {formatoHora(t.vence)}</p>
      {extra}
    </button>
  )
}
