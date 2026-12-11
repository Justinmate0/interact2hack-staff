import { sinVer } from '../dominio/reportes'
import type { Tarea } from '../dominio/tareas'
import { esAtrasada, estadoDe } from '../dominio/tareas'
import { Insignia, Marca, MarcaPrioridad, formatoHora, textoReabierta } from '../componentes/Basicos'
import { escalon } from '../componentes/movimiento'
import { nombreDe, type Comun } from './comunes'

// Marca de R13: otro administrador está editando la tarea.
export function MarcaEdicion({ c, t }: { c: Comun; t: Tarea }) {
  if (!t.enEdicionPor) return null
  const yo = t.enEdicionPor === c.usuario.id
  return <Marca tipo="enEdicion" texto={yo ? 'La estás editando' : `En edición por ${nombreDe(c, t.enEdicionPor) ?? 'otro administrador'}`} />
}

export function TarjetaAdmin({ c, t, onAbrir, recien, i }: { c: Comun; t: Tarea; onAbrir: () => void; recien?: boolean; i: number }) {
  const e = estadoDe(t, c.ahora)
  const nombres = t.responsables.map((id) => nombreDe(c, id)).filter(Boolean)
  const hechos = t.pasos.filter((p) => p.hecho).length
  return (
    <button id={`tarjeta-${t.id}`} className={`tarjeta presionable entra ${e === 'vencida' ? 'vencida' : ''} ${recien ? 'recien' : ''}`} style={escalon(i)} onClick={onAbrir}>
      <div className="fila">
        <Insignia estado={e} />
        {e !== 'completada' && sinVer(c.datos.reportes, t.id).length > 0 && <Marca tipo="problema" />}
        <MarcaPrioridad t={t} ahora={c.ahora} />
        {t.urgente && <Marca tipo="urgente" />}
        {e === 'vencida' && t.responsables.length === 0 && <Marca tipo="sinResponsables" />}
        {esAtrasada(t, c.ahora) && <Marca tipo="atrasada" />}
        {!!t.reabiertaVeces && <Marca tipo="reabierta" texto={textoReabierta(t.reabiertaVeces)} />}
        <MarcaEdicion c={c} t={t} />
      </div>
      <h2>{t.titulo}</h2>
      <p className="suave">{t.lugar} · <span className={e !== 'completada' && e !== 'vencida' && new Date(t.vence).getTime() - c.ahora < 3600000 ? 'negrita' : ''}>{formatoHora(t.vence)}</span></p>
      <p className="suave">{nombres.length ? `Responsables: ${nombres.join(', ')}` : t.urgente ? 'Abierta a todo el staff' : 'Sin responsables'}</p>
      {(e === 'enEjecucion' || esAtrasada(t, c.ahora)) && t.ejecutaPor && <p className="suave">{e === 'vencida' ? 'La termina' : 'Ejecuta'}: {nombreDe(c, t.ejecutaPor)}</p>}
      {e === 'enEjecucion' && (
        <div className="progreso chico" aria-hidden="true"><div style={{ transform: `scaleX(${hechos / t.pasos.length})` }} /></div>
      )}
      {t.observaciones && <p className="observacion">«{t.observaciones}»</p>}
      {t.completadaPor && <p className="suave">Completó: {nombreDe(c, t.completadaPor)}</p>}
    </button>
  )
}
