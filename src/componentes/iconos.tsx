import type { Estado } from '../dominio/tareas'

// Todos los iconos son círculos de 16 px con trazo de 1,6 px (DESIGN.md §5.6).
const p = { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', 'aria-hidden': true } as const

export type Icono = Estado | 'porVencer' | 'sinConexion' | 'atencion' | 'urgente' | 'sinResponsables' | 'exito' | 'error'
  | 'misTareas' | 'historial' | 'perfil' | 'tablero' | 'equipo' | 'crear' | 'cerrar' | 'plegar' | 'cargando' | 'mapa' | 'enEdicion' | 'atrasada' | 'reabierta' | 'desactivado'

export function IconoCirculo({ tipo, clase }: { tipo: Icono; clase?: string }) {
  const aro = <circle cx="8" cy="8" r="6.6" />
  const q = { ...p, className: clase }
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
    case 'misTareas': return <svg {...q}>{aro}<path d="M5.2 5.8h5.6M5.2 8h5.6M5.2 10.2h3.6" /></svg>
    case 'historial': return <svg {...q}>{aro}<path d="M10.6 6.2A3 3 0 1 0 11 8.6" /><path d="M10.9 4.4v2.1H8.8" /></svg>
    case 'perfil': return <svg {...q}>{aro}<circle cx="8" cy="6.4" r="1.7" /><path d="M4.9 11.6a3.3 3.3 0 0 1 6.2 0" /></svg>
    case 'tablero': return <svg {...q}>{aro}<g fill="currentColor" stroke="none"><circle cx="6.3" cy="6.3" r="1.1" /><circle cx="9.7" cy="6.3" r="1.1" /><circle cx="6.3" cy="9.7" r="1.1" /><circle cx="9.7" cy="9.7" r="1.1" /></g></svg>
    case 'equipo': return <svg {...q}>{aro}<g fill="currentColor" stroke="none"><circle cx="6" cy="8" r="1.4" /><circle cx="10" cy="8" r="1.4" /></g></svg>
    case 'crear': return <svg {...q}>{aro}<path d="M8 5v6M5 8h6" /></svg>
    case 'cerrar': return <svg {...q}>{aro}<path d="M6 6l4 4M10 6l-4 4" /></svg>
    case 'plegar': return <svg {...q}>{aro}<path d="M5.6 7l2.4 2.4L10.4 7" /></svg>
    case 'mapa': return <svg {...q}>{aro}<path d="M4.6 6l2.2-1 2.4 1 2.2-1v5l-2.2 1-2.4-1-2.2 1z" /></svg>
    case 'atrasada': return <svg {...q}>{aro}<path d="M8 4.6V8l2.4 1.6" /><circle cx="8" cy="8" r="0.6" fill="currentColor" stroke="none" /></svg>
    case 'desactivado': return <svg {...q}>{aro}<path d="M6.6 5.6v4.8M9.4 5.6v4.8" /></svg>
    case 'reabierta': return <svg {...q}>{aro}<path d="M5.4 9.6A3 3 0 1 0 5.6 6.2" /><path d="M5.2 4.4v2.1h2.1" /></svg>
    case 'enEdicion': return <svg {...q}>{aro}<path d="M5 8h6" /></svg>
    case 'cargando': return <svg {...q} className={`girando ${clase ?? ''}`}><path d="M8 1.4a6.6 6.6 0 1 1-6.6 6.6" /></svg>
  }
}
