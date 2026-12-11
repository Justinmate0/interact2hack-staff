import type { Estado } from '../dominio/tareas'
import type { Urgencia } from '../dominio/mapa'

// Todos los iconos son círculos de 16 px con trazo de 1,6 px (DESIGN.md §5.6).
const p = { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', 'aria-hidden': true } as const

export type Icono = Estado | 'porVencer' | 'sinConexion' | 'atencion' | 'urgente' | 'sinResponsables' | 'exito' | 'error'
  | 'misTareas' | 'historial' | 'perfil' | 'tablero' | 'equipo' | 'crear' | 'cerrar' | 'plegar' | 'cargando' | 'mapa' | 'enEdicion' | 'atrasada' | 'reabierta' | 'desactivado' | 'ayuda'
  | 'prioridadAlta' | 'prioridadBaja' | 'buscar' | 'externo' | 'problema'

// Spec 10 (H-34): los destinos de la barra tienen un dibujo propio dentro del aro y una versión
// rellena para el destino activo: el aro se llena con el color del texto y el dibujo toma `--fondo-icono`.
const DESTINOS = {
  misTareas: <><path d="M4.7 6.1l.8.8 1.4-1.5" /><path d="M8.6 6h2.7" /><path d="M4.7 9.9l.8.8 1.4-1.5" /><path d="M8.6 9.8h2.7" /></>,
  historial: <><path d="M4.9 8a3.1 3.1 0 1 0 .9-2.2" /><path d="M5.6 4.4v1.5h1.5" /><path d="M8 6.3V8l1.2.8" /></>,
  perfil: <><circle cx="8" cy="6.3" r="1.8" /><path d="M4.8 11.6a3.4 3.4 0 0 1 6.4 0" /></>,
  tablero: <><path d="M5.4 10.6V8.4" /><path d="M8 10.6V5.4" /><path d="M10.6 10.6V7" /></>,
  equipo: <><circle cx="6.2" cy="6.6" r="1.4" /><circle cx="10" cy="7" r="1.1" /><path d="M3.9 10.9a2.5 2.5 0 0 1 4.6 0" /><path d="M8.9 10.2a2 2 0 0 1 3 .3" /></>,
  mapa: <><path d="M8 11.6S5.5 9.3 5.5 7.4a2.5 2.5 0 0 1 5 0c0 1.9-2.5 4.2-2.5 4.2z" /><circle cx="8" cy="7.3" r=".9" fill="currentColor" stroke="none" /></>,
} as const
type IconoDestino = keyof typeof DESTINOS
const esDestino = (t: Icono): t is IconoDestino => t in DESTINOS

export function IconoCirculo({ tipo, clase, relleno = false }: { tipo: Icono; clase?: string; relleno?: boolean }) {
  const aro = <circle cx="8" cy="8" r="6.6" />
  const q = { ...p, className: clase }
  if (esDestino(tipo)) {
    return (
      <svg {...q} className={`${relleno ? 'icono-relleno' : ''} ${clase ?? ''}`.trim() || undefined}>
        <circle className="aro" cx="8" cy="8" r="6.6" />
        <g className="glifo">{DESTINOS[tipo]}</g>
      </svg>
    )
  }
  switch (tipo) {
    case 'noAsignado': return <svg {...q}>{aro}</svg>
    case 'pendiente': return <svg {...q}>{aro}<path d="M8 1.4a6.6 6.6 0 0 1 0 13.2z" fill="currentColor" stroke="none" /></svg>
    case 'enEjecucion': return <svg {...q}>{aro}<circle className="punto" cx="8" cy="8" r="2.2" fill="currentColor" stroke="none" /></svg>
    case 'completada': case 'exito': return <svg {...q}>{aro}<path className="trazo-visto" d="M5 8.3l2 2 4-4.2" /></svg>
    case 'vencida': case 'error': return <svg {...q}>{aro}<path d="M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8" /></svg>
    case 'urgente': return <svg {...q}><circle cx="8" cy="8" r="6.6" fill="currentColor" /></svg>
    case 'sinResponsables': return <svg {...q}><circle cx="8" cy="8" r="6.6" strokeDasharray="2.2 2" /></svg>
    case 'porVencer': return <svg {...q}>{aro}<path d="M8 4.6V8l2.4 1.6" /></svg>
    case 'sinConexion': return <svg {...q}>{aro}<path d="M3.4 12.6L12.6 3.4" /></svg>
    case 'atencion': return <svg {...q}>{aro}<path d="M8 4.6v4M8 11v.1" /></svg>
    case 'crear': return <svg {...q}>{aro}<path d="M8 5v6M5 8h6" /></svg>
    case 'cerrar': return <svg {...q}>{aro}<path d="M6 6l4 4M10 6l-4 4" /></svg>
    case 'plegar': return <svg {...q}>{aro}<path d="M5.6 7l2.4 2.4L10.4 7" /></svg>
    case 'atrasada': return <svg {...q}>{aro}<path d="M8 4.6V8l2.4 1.6" /><circle cx="8" cy="8" r="0.6" fill="currentColor" stroke="none" /></svg>
    case 'desactivado': return <svg {...q}>{aro}<path d="M6.6 5.6v4.8M9.4 5.6v4.8" /></svg>
    case 'reabierta': return <svg {...q}>{aro}<path d="M5.4 9.6A3 3 0 1 0 5.6 6.2" /><path d="M5.2 4.4v2.1h2.1" /></svg>
    case 'ayuda': return <svg {...q}>{aro}<path d="M6.3 6.3a1.8 1.8 0 1 1 2.4 1.7c-.4.2-.7.5-.7 1v.4" /><path d="M8 11.2v.1" /></svg>
    case 'prioridadAlta': return <svg {...q}>{aro}<path d="M5.4 8.6L8 6l2.6 2.6" /><path d="M5.4 11L8 8.4l2.6 2.6" /></svg>
    case 'prioridadBaja': return <svg {...q}>{aro}<path d="M5.4 7L8 9.6 10.6 7" /></svg>
    case 'problema': return <svg {...q}>{aro}<path d="M6 11.4V4.6h4.2l-.9 1.8.9 1.8H6" /></svg>
    case 'buscar': return <svg {...q}>{aro}<circle cx="7.4" cy="7.4" r="2.1" /><path d="M9 9l1.8 1.8" /></svg>
    case 'externo': return <svg {...q}>{aro}<path d="M6.4 9.6l3.6-3.6" /><path d="M7.4 6h2.6v2.6" /></svg>
    case 'enEdicion': return <svg {...q}>{aro}<path d="M5 8h6" /></svg>
    case 'cargando': return <svg {...q} className={`girando ${clase ?? ''}`}><path d="M8 1.4a6.6 6.6 0 1 1-6.6 6.6" /></svg>
  }
}

// Icono de la urgencia de un lugar del mapa (spec 09 y 12).
export const ICONO_URGENCIA: Record<Urgencia, Icono> = {
  vencida: 'vencida', atrasada: 'atrasada', porVencer: 'porVencer', enEjecucion: 'enEjecucion',
  pendiente: 'pendiente', noAsignado: 'noAsignado', completadas: 'completada', sinTareas: 'sinResponsables', // aro punteado: no hay nada
}
