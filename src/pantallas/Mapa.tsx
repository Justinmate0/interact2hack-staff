import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { agregarLugar, estadoDe, type Estado, type Tarea } from '../dominio/tareas'
import { Aviso, nombreEstado } from '../componentes/Basicos'
import { dentroDelCampus, type Punto } from '../dominio/mapa'
import { IconoCirculo } from '../componentes/iconos'
import { Hoja } from '../componentes/Hoja'
import { escalon, useFueraDeVista } from '../componentes/movimiento'
import { accion, Avatar, Campo, EncabezadoCompacto, EstadoVacio, nombreDe, PorConfirmar, Titulo, type Comun } from './comunes'
import { TarjetaAdmin } from './TarjetaAdmin'
import * as servicio from '../datos/servicio'

// H-31.d: MapLibre se descarga solo al abrir la vista 3D.
const Mapa3D = lazy(() => import('./Mapa3D'))

// H-31.b: sin WebGL no hay mapa 3D.
function hayWebGL(): boolean {
  try {
    const lienzo = document.createElement('canvas')
    return !!(lienzo.getContext('webgl2') || lienzo.getContext('webgl'))
  } catch { return false }
}

// Si el archivo de MapLibre no descarga (sin internet o tras una nueva publicación), la app no se cae:
// se avisa y se vuelve a la lista (H-31.b).
class SiFallaElMapa extends Component<{ onFalla: () => void; children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false }
  static getDerivedStateFromError() { return { fallo: true } }
  componentDidCatch() { this.props.onFalla() }
  render() { return this.state.fallo ? null : this.props.children }
}

const ORDEN: Estado[] = ['vencida', 'enEjecucion', 'pendiente', 'noAsignado', 'completada']

// Idea nuestra: un mapa esquemático (no es GPS) con las tareas de cada lugar y quién las tiene.
export function Mapa({ c, onAbrir }: { c: Comun; onAbrir: (id: string) => void }) {
  const [ref, fuera] = useFueraDeVista<HTMLHeadingElement>()
  const [lugar, setLugar] = useState<string | null>(null)
  const [nuevo, setNuevo] = useState(false)
  const [webgl] = useState(hayWebGL)
  const [vista, setVista] = useState<'3d' | 'lista'>(() => (webgl && navigator.onLine ? '3d' : 'lista'))
  const [falla, setFalla] = useState(() => !webgl ? 'Este dispositivo no puede mostrar mapas 3D.' : navigator.onLine ? '' : 'Sin conexión: el mapa necesita internet.')
  const fallar = (m: string) => { setFalla(m); setVista('lista'); setUbicando(null) }
  const reintentar = () => { setFalla(''); setVista('3d') }
  // Al volver la conexión se puede intentar otra vez (sin WebGL no hay nada que reintentar).
  useEffect(() => { if (c.conectado && webgl) setFalla((f) => (f.startsWith('Sin conexión') ? '' : f)) }, [c.conectado, webgl])
  const [ubicando, setUbicando] = useState<string | null>(null)
  const [errorUbicar, setErrorUbicar] = useState('')
  const ubicar = async (p: Punto) => {
    if (!ubicando) return
    if (!dentroDelCampus(p)) { setErrorUbicar('Ese punto está fuera del campus. Toca un lugar dentro de la USFQ.'); return }
    const nombre = ubicando
    setUbicando(null); setErrorUbicar('')
    c.cambiar((d) => ({ ...d, ubicaciones: { ...d.ubicaciones, [nombre]: p } }))
    await accion(c, servicio.ubicarLugar(nombre, p), `«${nombre}» quedó en el mapa.`)
  }
  const quitarDelMapa = (nombre: string) => {
    c.cambiar((d) => { const u = { ...d.ubicaciones }; delete u[nombre]; return { ...d, ubicaciones: u } })
    void accion(c, servicio.ubicarLugar(nombre, null), `«${nombre}» salió del mapa.`)
  }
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
      <fieldset className="segmentos dos" aria-label="Vista del mapa">
        {(['3d', 'lista'] as const).map((v) => (
          <label key={v} className="segmento">
            <input type="radio" name="vista-mapa" checked={vista === v} disabled={v === '3d' && !!falla} onChange={() => { setVista(v); setUbicando(null); setErrorUbicar('') }} />
            <span>{v === '3d' ? 'Mapa 3D' : 'Lista'}</span>
          </label>
        ))}
      </fieldset>
      {falla && (
        <Aviso tipo="atencion" icono="atencion">
          {falla} Te mostramos la lista de lugares.
          {webgl && <> <button className="enlace" onClick={reintentar}>Reintentar</button></>}
        </Aviso>
      )}

      {vista === '3d' && !falla && (
        <>
          {ubicando && (
            <div className="franja-ubicar" role="status">
              <span>Toca el mapa donde está «{ubicando}» o usa el centro.</span>
              <button className="boton secundario chico presionable" onClick={() => { setUbicando(null); setErrorUbicar('') }}>Cancelar</button>
            </div>
          )}
          {errorUbicar && <Aviso tipo="error" icono="error">{errorUbicar}</Aviso>}
          <SiFallaElMapa onFalla={() => fallar(navigator.onLine ? 'El mapa no se pudo abrir.' : 'Sin conexión: el mapa necesita internet.')}>
            <Suspense fallback={<p className="suave" role="status"><IconoCirculo tipo="cargando" /> Cargando el mapa…</p>}>
              <Mapa3D ubicaciones={c.datos.ubicaciones} tareasDe={deLugar} ahora={c.ahora} ubicando={ubicando}
                onElegir={setLugar} onUbicar={(p) => void ubicar(p)} onFalla={fallar} />
            </Suspense>
          </SiFallaElMapa>
          <p className="suave atribucion-mapa">Mapa: OpenFreeMap · © OpenMapTiles · © colaboradores de OpenStreetMap. Los edificios salen de OpenStreetMap.</p>
          <PorConfirmar id="S-30" />
          {lugares.some((l) => !c.datos.ubicaciones[l]) && (
            <section className="sin-ubicar" aria-labelledby="titulo-sin-ubicar">
              <h2 id="titulo-sin-ubicar" className="subtitulo">Sin ubicar en el mapa</h2>
              <ul className="lista-dia">
                {lugares.filter((l) => !c.datos.ubicaciones[l]).map((l) => (
                  <li key={l} className="fila-persona">
                    <span className="fila-persona-nombre">{l}</span>
                    <span className="suave">{deLugar(l).filter((t) => estadoDe(t, c.ahora) !== 'completada').length} activas</span>
                    <button className="boton secundario chico presionable" disabled={!c.conectado || !c.datos.lugares.includes(l)}
                      onClick={() => { setUbicando(l); setErrorUbicar('') }}>Ubicar</button>
                  </li>
                ))}
              </ul>
              {!c.conectado && <p className="suave">Sin conexión: no se puede guardar.</p>}
            </section>
          )}
        </>
      )}

      {vista === 'lista' && (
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
      )}
      {vista === 'lista' && <Leyenda />}

      {lugar && (
        <Hoja titulo={lugar} onCerrar={() => setLugar(null)}>
          {(cerrar) => (
            <>
              {c.datos.lugares.includes(lugar) && webgl && !falla && (
                <div className="acciones-lugar">
                  <button className="boton secundario chico presionable" disabled={!c.conectado}
                    onClick={() => cerrar(() => { setVista('3d'); setUbicando(lugar) })}>{c.datos.ubicaciones[lugar] ? 'Mover en el mapa' : 'Ubicar en el mapa'}</button>
                  {c.datos.ubicaciones[lugar] && (
                    <button className="boton secundario chico presionable" disabled={!c.conectado} onClick={() => cerrar(() => quitarDelMapa(lugar))}>Quitar del mapa</button>
                  )}
                </div>
              )}
              <TareasDelLugar c={c} tareas={delLugar} onAbrir={(id) => cerrar(() => onAbrir(id))} />
            </>
          )}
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
