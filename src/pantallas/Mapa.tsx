import { useState } from 'react'
import { agregarLugar, estadoDe, type Estado, type Tarea } from '../dominio/tareas'
import { nombreEstado } from '../componentes/Basicos'
import { IconoCirculo } from '../componentes/iconos'
import { Hoja } from '../componentes/Hoja'
import { escalon, useFueraDeVista } from '../componentes/movimiento'
import { accion, Avatar, Campo, EncabezadoCompacto, EstadoVacio, nombreDe, Titulo, type Comun } from './comunes'
import { TarjetaAdmin } from './TarjetaAdmin'
import * as servicio from '../datos/servicio'

const ORDEN: Estado[] = ['vencida', 'enEjecucion', 'pendiente', 'noAsignado', 'completada']

// Idea nuestra: un mapa esquemático (no es GPS) con las tareas de cada lugar y quién las tiene.
export function Mapa({ c, onAbrir }: { c: Comun; onAbrir: (id: string) => void }) {
  const [ref, fuera] = useFueraDeVista<HTMLHeadingElement>()
  const [lugar, setLugar] = useState<string | null>(null)
  const [nuevo, setNuevo] = useState(false)
  const vivas = c.datos.tareas.filter((t) => !t.eliminada)
  const deLugar = (l: string) => vivas.filter((t) => t.lugar === l).sort((a, b) => a.vence.localeCompare(b.vence))
  const lugares = [...c.datos.lugares, ...new Set(vivas.map((t) => t.lugar).filter((l) => !c.datos.lugares.includes(l)))]
  const delLugar = lugar ? deLugar(lugar) : []

  return (
    <>
      <EncabezadoCompacto titulo="Mapa" fuera={fuera} />
      <Titulo texto="Mapa" refTitulo={ref}
        accion={<button className="boton secundario chico presionable" onClick={() => setNuevo(true)}><IconoCirculo tipo="crear" /> Agregar lugar</button>}>
        <p className="suave">Qué pasa en cada lugar del evento y quién está a cargo. Toca un lugar para ver sus tareas.</p>
        <span className="nota-idea"><IconoCirculo tipo="atencion" /> Idea nuestra · por confirmar con el cliente. Muestra dónde están las tareas, no la ubicación en tiempo real de nadie.</span>
      </Titulo>
      <div className="mapa" role="list">
        {lugares.map((l, i) => {
          const ts = deLugar(l)
          const activas = ts.filter((t) => estadoDe(t, c.ahora) !== 'completada')
          const cuenta = (e: Estado) => ts.filter((t) => estadoDe(t, c.ahora) === e).length
          const enCurso = cuenta('enEjecucion') > 0
          const vencidas = cuenta('vencida')
          const personas = [...new Set(activas.flatMap((t) => (t.ejecutaPor && estadoDe(t, c.ahora) === 'enEjecucion' ? [t.ejecutaPor] : t.responsables)))]
          return (
            <div role="listitem" key={l} className="zona-celda" style={escalon(i)}>
              <button className={`zona presionable ${vencidas ? 'con-vencidas' : ''} ${ts.length === 0 ? 'vacia' : ''}`} onClick={() => setLugar(l)}
                aria-label={`${l}: ${activas.length} tareas activas${vencidas ? `, ${vencidas} vencidas` : ''}`}>
                <span className="zona-cabeza">
                  <strong>{l}</strong>
                  {enCurso && <span className="zona-pulso" aria-hidden="true" />}
                </span>
                <span className="zona-cifra" aria-hidden="true">{activas.length}<small>{activas.length === 1 ? ' activa' : ' activas'}</small></span>
                <span className="zona-estados" aria-hidden="true">
                  {ORDEN.filter((e) => cuenta(e) > 0).map((e) => (
                    <span key={e} className={`zona-estado e-${e}`} title={nombreEstado(e)}><IconoCirculo tipo={e} />{cuenta(e)}</span>
                  ))}
                  {ts.length === 0 && <span className="suave">Sin tareas</span>}
                </span>
                {personas.length > 0 && (
                  <span className="zona-personas" aria-hidden="true">
                    {personas.slice(0, 4).map((id) => <Avatar key={id} nombre={nombreDe(c, id) ?? '?'} foto={c.datos.usuarios.find((x) => x.id === id)?.foto} tam="chico" />)}
                    {personas.length > 4 && <span className="avatar chico">+{personas.length - 4}</span>}
                  </span>
                )}
              </button>
            </div>
          )
        })}
      </div>
      <Leyenda />

      {lugar && (
        <Hoja titulo={lugar} onCerrar={() => setLugar(null)}>
          {(cerrar) => <TareasDelLugar c={c} tareas={delLugar} onAbrir={(id) => cerrar(() => onAbrir(id))} />}
        </Hoja>
      )}
      {nuevo && (
        <Hoja titulo="Agregar lugar" onCerrar={() => setNuevo(false)}>
          {(cerrar) => <NuevoLugar c={c} onListo={(l) => cerrar(() => c.avisar(`«${l}» agregado a los lugares.`))} />}
        </Hoja>
      )}
    </>
  )
}

function Leyenda() {
  return (
    <div className="leyenda suave" aria-hidden="true">
      <span><span className="zona-pulso quieto" /> Alguien está ejecutando una tarea ahí</span>
      <span><span className="leyenda-borde" /> Hay tareas vencidas</span>
    </div>
  )
}

function TareasDelLugar({ c, tareas, onAbrir }: { c: Comun; tareas: Tarea[]; onAbrir: (id: string) => void }) {
  const activas = tareas.filter((t) => estadoDe(t, c.ahora) !== 'completada')
  const hechas = tareas.filter((t) => estadoDe(t, c.ahora) === 'completada')
  if (tareas.length === 0) return <EstadoVacio texto="No hay tareas en este lugar." />
  return (
    <div className="lista">
      {activas.map((t, i) => <TarjetaAdmin key={t.id} c={c} t={t} i={i} onAbrir={() => onAbrir(t.id)} />)}
      {hechas.length > 0 && <span className="etiqueta">Completadas · {hechas.length}</span>}
      {hechas.map((t, i) => <TarjetaAdmin key={t.id} c={c} t={t} i={activas.length + i} onAbrir={() => onAbrir(t.id)} />)}
    </div>
  )
}

function NuevoLugar({ c, onListo }: { c: Comun; onListo: (l: string) => void }) {
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState('')
  return (
    <form className="formulario" onSubmit={(e) => {
      e.preventDefault()
      const r = agregarLugar(c.datos.lugares, nombre)
      if (!r.ok) { setError(r.motivo); return }
      const nuevoNombre = r.lugares[r.lugares.length - 1]
      void accion(c, servicio.agregarLugar(nuevoNombre)).then((hecho) => { if (hecho) onListo(nuevoNombre) })
    }}>
      <p className="suave">Queda disponible al crear o editar tareas (R8).</p>
      <Campo id="lugar-nuevo" etiqueta="Nombre del lugar" valor={nombre} onCambiar={(v) => { setNombre(v); setError('') }} error={error} autoComplete="off" />
      <button className="boton primario presionable" type="submit" disabled={!c.conectado}>Agregar</button>
    </form>
  )
}
