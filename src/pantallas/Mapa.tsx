import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { agregarLugar, estadoDe, type Tarea } from '../dominio/tareas'
import { Aviso, ComoLlegar } from '../componentes/Basicos'
import { enlacesComoLlegar } from '../dominio/organizar'
import { dentroDelCampus, LARGO_REFERENCIA, validarReferencia, desgloseLugar, lugaresPorUrgencia, type Punto, type ResumenLugar, type Urgencia } from '../dominio/mapa'
import { ICONO_URGENCIA, IconoCirculo } from '../componentes/iconos'
import { Hoja } from '../componentes/Hoja'
import { escalon, useFueraDeVista } from '../componentes/movimiento'
import { accion, Avatar, Campo, EncabezadoCompacto, EstadoVacio, nombreDe, Titulo, type Comun } from './comunes'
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
  const [resaltado, setResaltado] = useState<{ lugar: string; vez: number } | null>(null)
  const verEnMapa = (l: string) => setResaltado((r) => ({ lugar: l, vez: (r?.vez ?? 0) + 1 }))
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
  const ordenados = lugaresPorUrgencia(lugares, deLugar, c.ahora) // H-41.b, H-42.b

  return (
    <>
      <EncabezadoCompacto titulo="Mapa" fuera={fuera} />
      <Titulo texto="Mapa" refTitulo={ref}
        accion={<button className="boton secundario chico presionable" onClick={() => setNuevo(true)}><IconoCirculo tipo="crear" /> Agregar lugar</button>}>
        <p className="suave">Qué pasa en cada lugar del evento. Toca un lugar para ver sus tareas. Muestra dónde están las tareas, no dónde está cada persona.</p>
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
              <Mapa3D ubicaciones={c.datos.ubicaciones} tareasDe={deLugar} ahora={c.ahora} ubicando={ubicando} resaltado={resaltado}
                onElegir={setLugar} onUbicar={(p) => void ubicar(p)} onFalla={fallar} />
            </Suspense>
          </SiFallaElMapa>
          <LeyendaColores />
          <ListaLugares c={c} lugares={ordenados} onAbrir={setLugar} onVer={verEnMapa}
            onUbicar={(l) => { setUbicando(l); setErrorUbicar('') }} />
          <p className="suave atribucion-mapa">Mapa: OpenFreeMap · © OpenMapTiles · © colaboradores de OpenStreetMap. Los edificios salen de OpenStreetMap.</p>
        </>
      )}

      {vista === 'lista' && (
      <div className="mapa" role="list">
        {ordenados.map(({ lugar: l, resumen }, i) => {
          const ts = deLugar(l)
          const enCurso = ts.some((t) => estadoDe(t, c.ahora) === 'enEjecucion')
          const partes = desgloseLugar(ts, c.ahora)
          const activas = ts.filter((t) => estadoDe(t, c.ahora) !== 'completada')
          const personas = [...new Set(activas.flatMap((t) => (t.ejecutaPor && estadoDe(t, c.ahora) === 'enEjecucion' ? [t.ejecutaPor] : t.responsables)))]
          return (
            <div role="listitem" key={l} className="zona-celda" style={escalon(i)}>
              <button className={`zona presionable u-${resumen.urgencia} ${ts.length === 0 ? 'vacia' : ''}`} onClick={() => setLugar(l)}
                aria-label={`${l}. ${resumen.activas} ${resumen.activas === 1 ? 'tarea activa' : 'tareas activas'}${partes.length ? `: ${partes.map((p) => p.texto).join(', ')}` : `, ${resumen.texto}`}${enCurso ? '. Alguien está ejecutando una tarea ahí' : ''}`}>
                <span className="zona-cabeza">
                  <strong>{l}</strong>
                  {enCurso && <span className="zona-pulso" aria-hidden="true" />}
                </span>
                <span className="zona-cifra" aria-hidden="true">{resumen.activas}<small>{resumen.activas === 1 ? ' activa' : ' activas'}</small></span>
                <span className="zona-estados" aria-hidden="true">
                  {partes.map((p) => (
                    <span key={p.urgencia} className={`zona-estado u-${p.urgencia}`}><IconoCirculo tipo={ICONO_URGENCIA[p.urgencia]} />{p.texto}</span>
                  ))}
                  {partes.length === 0 && <span className="suave">{resumen.texto}</span>}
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
              <FichaLugar c={c} lugar={lugar} />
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
    <div className="leyenda-mapa suave" aria-hidden="true">
      <span><span className="zona-pulso quieto" /> Alguien está ejecutando una tarea ahí</span>
      <span><span className="leyenda-borde" /> El borde toma el color del estado más urgente</span>
    </div>
  )
}

// H-41.a: qué significa cada color de los marcadores.
const COLORES: { u: Urgencia; texto: string }[] = [
  { u: 'vencida', texto: 'Vencida' }, { u: 'atrasada', texto: 'Atrasada' }, { u: 'porVencer', texto: 'Por vencer' },
  { u: 'enEjecucion', texto: 'En ejecución' }, { u: 'pendiente', texto: 'Pendiente' }, { u: 'noAsignado', texto: 'Sin asignar' },
  { u: 'completadas', texto: 'Todo completado' }, { u: 'sinTareas', texto: 'Sin tareas' },
]
function LeyendaColores() {
  return (
    <section className="leyenda-colores" aria-labelledby="titulo-colores">
      <h2 id="titulo-colores" className="subtitulo">Qué significa cada color</h2>
      <ul>
        {COLORES.map(({ u, texto }) => (
          <li key={u} className={`pildora-lugar u-${u}`}><IconoCirculo tipo={ICONO_URGENCIA[u]} />{texto}</li>
        ))}
      </ul>
      <p className="suave">Cada marcador muestra el estado más urgente de ese lugar.</p>
    </section>
  )
}

// H-41.b, H-41.c: los lugares del más urgente al menos urgente, con su estado en texto.
function ListaLugares({ c, lugares, onAbrir, onVer, onUbicar }: {
  c: Comun; lugares: { lugar: string; resumen: ResumenLugar }[]; onAbrir: (l: string) => void; onVer: (l: string) => void; onUbicar: (l: string) => void
}) {
  return (
    <section className="lista-lugares" aria-labelledby="titulo-lugares">
      <h2 id="titulo-lugares" className="subtitulo">Lugares</h2>
      {lugares.length === 0 && <EstadoVacio texto="Todavía no hay lugares. Agrega el primero con «Agregar lugar»." />}
      {lugares.length > 0 && <p className="suave">Del más urgente al menos urgente. Toca un lugar para ver sus tareas.</p>}
      <ul>
        {lugares.map(({ lugar, resumen }) => {
          const ubicado = !!c.datos.ubicaciones[lugar]
          return (
            <li key={lugar} className="lugar-fila">
              <button className="lugar-abrir presionable" onClick={() => onAbrir(lugar)}>
                <span className="lugar-texto">
                  <strong>{lugar}</strong>
                  <span className="lugar-meta">
                    <span className={`pildora-lugar u-${resumen.urgencia}`}><IconoCirculo tipo={ICONO_URGENCIA[resumen.urgencia]} />{resumen.texto}</span>
                    <span className="suave">{resumen.activas === 1 ? '1 activa' : `${resumen.activas} activas`}{ubicado ? '' : ' · sin ubicar'}</span>
                  </span>
                </span>
              </button>
              {ubicado ? (
                <button className="boton secundario chico presionable" onClick={() => onVer(lugar)} aria-label={`Ver ${lugar} en el mapa`}><IconoCirculo tipo="mapa" /> Ver</button>
              ) : c.datos.lugares.includes(lugar) ? (
                <button className="boton secundario chico presionable" disabled={!c.conectado} onClick={() => onUbicar(lugar)}
                  aria-label={`Ubicar ${lugar} en el mapa`}>Ubicar</button>
              ) : (
                <span className="suave lugar-nota">Escrito en la tarea: no se ubica</span>
              )}
            </li>
          )
        })}
      </ul>
      {!c.conectado && <p className="suave">Sin conexión: no se puede ubicar.</p>}
    </section>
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

// H-52: ficha del lugar con la referencia para llegar; el administrador la escribe aquí mismo.
function FichaLugar({ c, lugar }: { c: Comun; lugar: string }) {
  const referencia = c.datos.referencias?.[lugar] ?? ''
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState(referencia)
  const [error, setError] = useState('')
  const esAdmin = c.usuario.perfil === 'admin' && c.datos.lugares.includes(lugar)
  const ubicado = !!c.datos.ubicaciones[lugar]
  return (
    <section className="ficha-lugar" aria-label={`Ficha de ${lugar}`}>
      <span className="ficha-lugar-icono" aria-hidden="true"><IconoCirculo tipo="mapa" /></span>
      <div className="ficha-lugar-texto">
        {referencia ? <p className="ficha-lugar-ref">{referencia}</p> : <p className="suave">Todavía no tiene referencia</p>}
        <p className="suave">{ubicado ? 'Ubicado en el mapa 3D' : 'Sin ubicar en el mapa'}</p>
      </div>
      {ubicado && <div className="ficha-lugar-boton"><ComoLlegar enlaces={enlacesComoLlegar(c.datos.ubicaciones[lugar])} lugar={lugar} /></div>}
      {esAdmin && !editando && (
        <button className="boton secundario chico presionable ficha-lugar-boton" disabled={!c.conectado} onClick={() => { setTexto(referencia); setEditando(true) }}>
          {referencia ? 'Editar referencia' : 'Agregar referencia'}
        </button>
      )}
      {esAdmin && editando && (
        <form className="formulario ficha-lugar-form" onSubmit={(e) => {
          e.preventDefault()
          const r = validarReferencia(texto)
          if (!r.ok) { setError(r.motivo); return }
          void accion(c, servicio.describirLugar(lugar, r.referencia), r.referencia ? 'Referencia guardada.' : 'Referencia quitada.')
            .then((hecho) => { if (hecho) setEditando(false) })
        }}>
          <Campo id="referencia-lugar" etiqueta="Referencia para llegar" valor={texto} onCambiar={(v) => { setTexto(v); setError('') }} error={error}
            ayuda="Por ejemplo: Edificio H, junto a la pagoda. Déjala vacía para quitarla." autoComplete="off" maxLength={LARGO_REFERENCIA} autoFocus />
          <div className="fila">
            <button type="button" className="boton secundario chico presionable" onClick={() => setEditando(false)}>Cancelar</button>
            <button type="submit" className="boton primario chico presionable" disabled={!c.conectado}>Guardar referencia</button>
          </div>
        </form>
      )}
    </section>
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
      <p className="suave">Queda disponible al crear o editar tareas.</p>
      <Campo id="lugar-nuevo" etiqueta="Nombre del lugar" valor={nombre} onCambiar={(v) => { setNombre(v); setError('') }} error={error} autoComplete="off" />
      <button className="boton primario presionable" type="submit" disabled={!c.conectado}>Agregar</button>
    </form>
  )
}
