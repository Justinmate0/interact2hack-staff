import type { CSSProperties, ReactNode } from 'react'
import { esAtrasada, estadoDe, type Estado, type Tarea } from '../dominio/tareas'
import { IconoCirculo, type Icono } from './iconos'
import { marcaPrioridad } from '../dominio/organizar'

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
  prioridadAlta: { clase: 'marca-prioridad-alta', texto: 'Prioridad alta' }, // spec 16 (H-54.b)
  prioridadBaja: { clase: 'marca-prioridad-baja', texto: 'Prioridad baja' },
  problema: { clase: 'marca-problema', texto: 'Con problema' }, // spec 18 (H-61.a)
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

// H-57: tres enlaces para llegar a pie a un lugar ubicado en el mapa.
// H-54.b: en tarjetas solo la alta; en el detalle también la baja (conBaja).
export function MarcaPrioridad({ t, ahora, conBaja = false }: { t: Tarea; ahora: number; conBaja?: boolean }) {
  const m = marcaPrioridad(t, ahora)
  if (m === 'alta') return <Marca tipo="prioridadAlta" />
  if (m === 'baja' && conBaja) return <Marca tipo="prioridadBaja" />
  return null
}

export function ComoLlegar({ enlaces, lugar }: { enlaces: { google: string; apple: string; waze: string }; lugar: string }) {
  const apps = [['Google Maps', enlaces.google], ['Apple Maps', enlaces.apple], ['Waze', enlaces.waze]] as const
  return (
    <div className="como-llegar" role="group" aria-label={`Cómo llegar a ${lugar}`}>
      <p className="etiqueta">Cómo llegar <span className="como-llegar-nota"><IconoCirculo tipo="externo" /> se abre en otra app</span></p>
      <div className="como-llegar-enlaces">
        {apps.map(([nombre, url]) => (
          <a key={nombre} className="boton secundario chico presionable" href={url} target="_blank" rel="noopener noreferrer">
            {nombre}<span className="solo-lector"> (se abre en otra app)</span>
          </a>
        ))}
      </div>
    </div>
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
        <MarcaPrioridad t={t} ahora={ahora} />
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
