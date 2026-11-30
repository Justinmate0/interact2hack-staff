import type { Estado } from '../dominio/tareas'

// Todos los iconos son círculos de 16 px con trazo de 1,6 px (DESIGN.md §5.6).
const p = { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, 'aria-hidden': true } as const

export type Icono = Estado | 'porVencer' | 'sinConexion' | 'atencion' | 'urgente' | 'sinResponsables' | 'exito' | 'error'

export function IconoCirculo({ tipo }: { tipo: Icono }) {
  const aro = <circle cx="8" cy="8" r="6.6" />
  switch (tipo) {
    case 'noAsignado': return <svg {...p}>{aro}</svg>
    case 'pendiente': return <svg {...p}>{aro}<path d="M8 1.4a6.6 6.6 0 0 1 0 13.2z" fill="currentColor" stroke="none" /></svg>
    case 'enEjecucion': return <svg {...p}>{aro}<circle className="punto" cx="8" cy="8" r="2.2" fill="currentColor" stroke="none" /></svg>
    case 'completada': case 'exito': return <svg {...p}>{aro}<path d="M5 8.3l2 2 4-4.2" /></svg>
    case 'vencida': case 'error': return <svg {...p}>{aro}<path d="M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8" /></svg>
    case 'urgente': return <svg {...p}><circle cx="8" cy="8" r="6.6" fill="currentColor" /></svg>
    case 'sinResponsables': return <svg {...p}><circle cx="8" cy="8" r="6.6" strokeDasharray="2.2 2" /></svg>
    case 'porVencer': return <svg {...p}>{aro}<path d="M8 4.6V8l2.4 1.6" /></svg>
    case 'sinConexion': return <svg {...p}>{aro}<path d="M3.4 12.6L12.6 3.4" /></svg>
    case 'atencion': return <svg {...p}>{aro}<path d="M8 4.6v4M8 11v.1" /></svg>
  }
}
