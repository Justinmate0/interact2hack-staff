import { useEffect, useState } from 'react'
import {
  aplicarEdicion, choqueDeHora, esAtrasada, estadoDe, puedeReabrir, reabrir, gruposTablero, ORDEN_GRUPOS, puedeEditar, puedeEliminar, resolverLugar, textoRestante, validarIndicaciones,
  type Estado, type Grupo, type Paso, type Tarea,
} from '../dominio/tareas'
import { buscarPorNombre, disponiblesEnDia, disponiblesPara } from '../dominio/usuarios'
import * as servicio from '../datos/servicio'
import { Aviso, ComoLlegar, Insignia, Marca, MarcaPrioridad, formatoHora, nombreEstado, textoReabierta } from '../componentes/Basicos'
import { IconoCirculo, type Icono } from '../componentes/iconos'
import { Hoja } from '../componentes/Hoja'
import { ms, useCuenta, useFueraDeVista } from '../componentes/movimiento'
import { accion, reflejarTarea, Avatar, Campo, EncabezadoCompacto, EstadoVacio, nombreDe, Titulo, type Comun } from './comunes'
import { Marco } from './Marco'
import { Perfil } from './Perfil'
import { Equipo } from './Equipo'
import { Mapa } from './Mapa'
import { MarcaEdicion, TarjetaAdmin } from './TarjetaAdmin'
import { atencionAdmin } from '../dominio/guia'
import { Atencion, BotonAyuda, useAyuda } from './Orientacion'
import { ListaReportes } from './Reportes'
import { sinVer } from '../dominio/reportes'
import { buscarTareas, enlacesComoLlegar, PRIORIDADES, prioridadAltaActiva, type Prioridad } from '../dominio/organizar'
import { Buscador, SinResultados } from '../componentes/Buscador'

const TITULOS: Record<Grupo, string> = {
  vencidas: 'Vencidas', atrasadas: 'Atrasadas', porVencer: 'Próximas a vencer', enEjecucion: 'En ejecución',
  pendientes: 'Pendientes', sinAsignar: 'Sin asignar', completadas: 'Completadas',
}
const ICONO_GRUPO: Record<Grupo, Icono> = {
  vencidas: 'vencida', atrasadas: 'atrasada', porVencer: 'porVencer', enEjecucion: 'enEjecucion',
  pendientes: 'pendiente', sinAsignar: 'noAsignado', completadas: 'completada',
}
const TEXTO_PRIORIDAD: Record<Prioridad, string> = { alta: 'Alta', normal: 'Normal', baja: 'Baja' }
const INDICADORES: { estado: Estado; grupo: Grupo }[] = [
  { estado: 'completada', grupo: 'completadas' }, { estado: 'enEjecucion', grupo: 'enEjecucion' },
  { estado: 'pendiente', grupo: 'pendientes' }, { estado: 'noAsignado', grupo: 'sinAsignar' },
  { estado: 'vencida', grupo: 'vencidas' },
]

export function VistaAdmin({ c }: { c: Comun }) {
  const [pestana, setPestana] = useState('tablero')
  const [crear, setCrear] = useState(false)
  const [detalle, setDetalle] = useState<string | null>(null)
  const [editando, setEditando] = useState<string | null>(null)
  const [recien, setRecien] = useState<string | null>(null)
  const ayuda = useAyuda('admin')
  const vivas = c.datos.tareas.filter((t) => !t.eliminada)
  const vencidas = vivas.filter((t) => estadoDe(t, c.ahora) === 'vencida').length
  const tareaDetalle = vivas.find((t) => t.id === detalle)
  const tareaEditada = vivas.find((t) => t.id === editando)

  return (
    <Marco c={c} actual={pestana} onElegir={setPestana} onCrear={() => setCrear(true)}
      destinos={[
        { id: 'tablero', nombre: 'Tablero', icono: 'tablero', contador: vencidas, tipoContador: 'alerta', textoContador: 'vencidas' },
        { id: 'mapa', nombre: 'Mapa', icono: 'mapa' },
        { id: 'equipo', nombre: 'Equipo', icono: 'equipo' },
        { id: 'perfil', nombre: 'Perfil', icono: 'perfil' },
      ]}
      encima={<>
        {ayuda.hojas}
        {crear && (
          <Hoja titulo="Nueva tarea" onCerrar={() => setCrear(false)}>
            {(cerrar) => (
              <FormTarea c={c} onGuardada={(t) => cerrar(() => {
                setRecien(t.id); setPestana('tablero'); c.avisar('Tarea creada.')
              })} />
            )}
          </Hoja>
        )}
        {tareaDetalle && (
          <Hoja titulo="Detalle de la tarea" onCerrar={() => setDetalle(null)}>
            {(cerrar) => (
              <DetalleAdmin c={c} t={tareaDetalle}
                onEditar={() => cerrar(() => setEditando(tareaDetalle.id))}
                onEliminada={() => cerrar(() => c.avisar('Tarea eliminada. Queda guardada en el registro.'))}
                onReabierta={() => cerrar(() => c.avisar('Tarea reabierta. El staff la ve otra vez como pendiente.'))} />
            )}
          </Hoja>
        )}
        {tareaEditada && (
          <Hoja titulo="Editar tarea" onCerrar={() => setEditando(null)}>
            {(cerrar) => (
              <FormTarea c={c} tarea={tareaEditada} onGuardada={(t) => cerrar(() => {
                setRecien(t.id); c.avisar('Cambios guardados.')
              })} />
            )}
          </Hoja>
        )}
      </>}>
      {pestana === 'tablero' ? <Tablero c={c} recien={recien} onCrear={() => setCrear(true)} onAbrir={setDetalle} onEquipo={() => setPestana('equipo')} onAyuda={ayuda.verEstados} />
        : pestana === 'mapa' ? <Mapa c={c} onAbrir={setDetalle} />
        : pestana === 'equipo' ? <Equipo c={c} />
        : <Perfil c={c} onGuia={ayuda.verGuia} onEstados={ayuda.verEstados} />}
    </Marco>
  )
}

// R31, N-20, C-09: cuántos y quiénes del staff están disponibles hoy.
function HoyEnElEvento({ c, onEquipo }: { c: Comun; onEquipo: () => void }) {
  const hoy = disponiblesEnDia(c.datos.usuarios, new Date(c.ahora))
  const primeros = hoy.slice(0, 6).map((d) => d.usuario.nombre.split(' ')[0])
  return (
    <button className="tarjeta presionable hoy-evento entra" onClick={onEquipo}>
      <span className="fila separada"><strong>Hoy en el evento</strong><span className="suave">{hoy.length} del staff</span></span>
      <span className="nombres">
        {hoy.length === 0 ? 'Nadie del staff está disponible hoy.' : primeros.join(', ') + (hoy.length > primeros.length ? ` y ${hoy.length - primeros.length} más` : '')}
      </span>
    </button>
  )
}

function Indicador({ estado, n, onIr }: { estado: Estado; n: number; onIr: () => void }) {
  const cifra = useCuenta(n)
  return (
    <button className={`indicador presionable ${n === 0 ? 'cero' : ''} ${estado === 'vencida' && n > 0 ? 'alerta' : ''}`} onClick={onIr}
      aria-label={`${n} ${nombreEstado(estado)}. Ir al grupo`}>
      <span className="cifra" aria-hidden="true">{cifra}</span>
      <span className="nombre" aria-hidden="true"><IconoCirculo tipo={estado} />{nombreEstado(estado)}</span>
    </button>
  )
}

function Tablero({ c, recien, onCrear, onAbrir, onEquipo, onAyuda }: {
  c: Comun; recien: string | null; onCrear: () => void; onAbrir: (id: string) => void; onEquipo: () => void; onAyuda: () => void
}) {
  const vivas = c.datos.tareas.filter((t) => !t.eliminada)
  // H-55: la búsqueda recorta la lista; los indicadores siguen contando todo el evento.
  const [busqueda, setBusqueda] = useState('')
  const encontradas = buscarTareas(vivas, busqueda, (id) => nombreDe(c, id))
  const grupos = gruposTablero(encontradas, c.ahora)
  // H-49 y H-54.b: un toque filtra por estado o por prioridad alta; «Mostrar todas» vuelve a la lista agrupada.
  const [filtro, setFiltro] = useState<Grupo | 'todas' | 'prioridad'>('todas')
  const [ref, fuera] = useFueraDeVista<HTMLHeadingElement>()
  const total = vivas.length
  const hechas = gruposTablero(vivas, c.ahora).completadas.length
  const cuenta = (e: Estado) => vivas.filter((t) => estadoDe(t, c.ahora) === e).length
  const urgentes = prioridadAltaActiva(encontradas, c.ahora)
  const suave = () => (ms('--duracion-hoja') ? 'smooth' : 'auto') as ScrollBehavior
  const ir = (g: Grupo) => {
    setFiltro(g)
    requestAnimationFrame(() => document.getElementById('filtro-estados')?.scrollIntoView({ behavior: suave(), block: 'start' }))
  }
  // H-49.d: si el filtro elegido se queda sin tareas, vuelve a «Mostrar todas».
  // H-55.c: mientras hay búsqueda, el filtro se mantiene y la lista dice que nada coincide.
  const buscando = busqueda.trim().length > 0
  const vacio = (f: Grupo | 'prioridad') => (f === 'prioridad' ? urgentes : grupos[f]).length === 0
  const filtroVivo = filtro !== 'todas' && vacio(filtro) && !buscando ? 'todas' : filtro
  const enVista = filtroVivo === 'todas' ? encontradas.length : (filtroVivo === 'prioridad' ? urgentes : grupos[filtroVivo]).length
  const sinNada = buscando && enVista === 0
  const conTareas = ORDEN_GRUPOS.filter((g) => grupos[g].length > 0)
  const mostrados = filtroVivo === 'todas' ? conTareas : filtroVivo === 'prioridad' || sinNada ? [] : [filtroVivo]
  // Una tarea recién creada o editada siempre se ve: se borra la búsqueda.
  useEffect(() => { if (recien) setBusqueda('') }, [recien])
  useEffect(() => {
    if (recien) requestAnimationFrame(() => document.getElementById(`tarjeta-${recien}`)?.scrollIntoView({ behavior: suave(), block: 'center' }))
  }, [recien])
  let n = 0
  return (
    <>
      <EncabezadoCompacto titulo="Tablero" fuera={fuera} />
      <Titulo texto="Tablero" refTitulo={ref} accion={<BotonAyuda onClick={onAyuda} />} />
      {total > 0 && <Atencion items={atencionAdmin(vivas, c.ahora, c.datos.reportes, (id) => nombreDe(c, id))} onAbrir={onAbrir} />}
      <section className="panel entra" aria-label="Indicadores">
        <div className="indicadores">
          {INDICADORES.map(({ estado, grupo }) => <Indicador key={estado} estado={estado} n={cuenta(estado)} onIr={() => ir(grupo === 'vencidas' && grupos.vencidas.length === 0 ? 'atrasadas' : grupo)} />)}
        </div>
        <p>{hechas} de {total} completadas</p>
        <div className="riel"><div style={{ transform: `scaleX(${total ? hechas / total : 0})` }} /></div>
      </section>
      <HoyEnElEvento c={c} onEquipo={onEquipo} />
      {total === 0 && (
        <>
          <EstadoVacio texto="Todavía no hay tareas. Crea la primera con el botón de la barra." />
          <button className="boton primario presionable" onClick={onCrear}>Crear tarea</button>
        </>
      )}
      {total > 0 && (
        <section id="filtro-estados" className="filtro-estados-zona" aria-labelledby="filtro-estados-t" data-recorrido="estados">
          <h2 id="filtro-estados-t" className="subtitulo-lista">Tareas por estado</h2>
          <Buscador valor={busqueda} onCambiar={setBusqueda} resultados={enVista} />
          <div className="filtro-estados" role="group" aria-label="Filtrar por estado">
            {(urgentes.length > 0 || filtroVivo === 'prioridad') && (
              <button className="filtro-estado g-prioridad presionable" aria-pressed={filtroVivo === 'prioridad'} onClick={() => setFiltro(filtroVivo === 'prioridad' ? 'todas' : 'prioridad')}>
                <IconoCirculo tipo="prioridadAlta" />
                <span className="filtro-cifra">{urgentes.length}</span>
                <span className="filtro-nombre">Prioridad alta</span>
              </button>
            )}
            {ORDEN_GRUPOS.filter((g) => grupos[g].length > 0 || filtroVivo === g).map((g) => (
              <button key={g} className={`filtro-estado g-${g} presionable`} aria-pressed={filtroVivo === g} onClick={() => setFiltro(filtroVivo === g ? 'todas' : g)}>
                <IconoCirculo tipo={ICONO_GRUPO[g]} />
                <span className="filtro-cifra">{grupos[g].length}</span>
                <span className="filtro-nombre">{TITULOS[g]}</span>
              </button>
            ))}
            <button className="filtro-estado g-todas presionable" aria-pressed={filtroVivo === 'todas'} onClick={() => setFiltro('todas')}>
              <IconoCirculo tipo="tablero" />
              <span className="filtro-cifra">{encontradas.length}</span>
              <span className="filtro-nombre">Mostrar todas</span>
            </button>
          </div>
        </section>
      )}
      <div key={filtroVivo} className="grupos-filtrados">
        {sinNada && <SinResultados texto={busqueda} />}
        {filtroVivo === 'prioridad' && !sinNada && (
          <section className="grupo" id="grupo-prioridad" aria-labelledby="grupo-prioridad-t">
            <h2 className="grupo-titulo" id="grupo-prioridad-t">
              <span className="punto-grupo g-prioridad" aria-hidden="true" />Prioridad alta <span className="cuenta">{urgentes.length}</span>
            </h2>
            <div className="rejilla">
              {urgentes.map((t) => <TarjetaAdmin key={t.id} c={c} t={t} i={n++} recien={t.id === recien} onAbrir={() => onAbrir(t.id)} />)}
            </div>
          </section>
        )}
        {mostrados.map((g) => (
          <section key={g} className="grupo" id={`grupo-${g}`} aria-labelledby={`grupo-${g}-t`}>
            <h2 className="grupo-titulo" id={`grupo-${g}-t`}>
              <span className={`punto-grupo g-${g}`} aria-hidden="true" />{TITULOS[g]} <span className="cuenta">{grupos[g].length}</span>
            </h2>
            <div className="rejilla">
              {grupos[g].map((t) => <TarjetaAdmin key={t.id} c={c} t={t} i={n++} recien={t.id === recien} onAbrir={() => onAbrir(t.id)} />)}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}

function DetalleAdmin({ c, t, onEditar, onEliminada, onReabierta }: { c: Comun; t: Tarea; onEditar: () => void; onEliminada: () => void; onReabierta: () => void }) {
  const [modo, setModo] = useState<'ver' | 'eliminar' | 'reabrir'>('ver')
  const e = estadoDe(t, c.ahora)
  const edicion = puedeEditar(t, c.ahora, c.usuario.id)
  const borrado = puedeEliminar(t, c.ahora, c.usuario.id)
  const hechos = t.pasos.filter((p) => p.hecho).length
  const responsables = c.datos.usuarios.filter((u) => t.responsables.includes(u.id))

  if (modo === 'reabrir') return <FormReabrir c={c} t={t} onCancelar={() => setModo('ver')} onReabierta={onReabierta} />

  if (modo === 'eliminar') {
    return (
      <div className="confirmacion">
        <p><strong>«{t.titulo}»</strong> deja de verse en el tablero y en las listas del staff.</p>
        <p className="suave">No se pierde: queda guardada en el registro.</p>
        {!borrado.ok && <Aviso tipo="error" icono="error">{borrado.motivo}</Aviso>}
        <button className="boton peligro presionable" disabled={!borrado.ok || !c.conectado} onClick={() => {
          const actual = c.datos.tareas.find((x) => x.id === t.id)
          if (!actual || !puedeEliminar(actual, c.ahora, c.usuario.id).ok) return
          void accion(c, servicio.eliminarTarea(actual.id)).then((hecho) => { if (hecho) onEliminada() })
        }}>Sí, eliminar</button>
        <button className="boton secundario presionable" onClick={() => setModo('ver')}>Cancelar</button>
      </div>
    )
  }

  return (
    <div className="formulario detalle-admin">
      <div className="fila">
        <Insignia estado={e} />
        {t.urgente && <Marca tipo="urgente" />}
        {sinVer(c.datos.reportes, t.id).length > 0 && e !== 'completada' && <Marca tipo="problema" />}
        <MarcaPrioridad t={t} ahora={c.ahora} conBaja />
        {esAtrasada(t, c.ahora) && <Marca tipo="atrasada" />}
        {!!t.reabiertaVeces && <Marca tipo="reabierta" texto={textoReabierta(t.reabiertaVeces)} />}
        <MarcaEdicion c={c} t={t} />
      </div>
      <div>
        <h2 className="titulo-detalle">{t.titulo}</h2>
        <p className="suave">{t.lugar} · {formatoHora(t.vence)} · {textoRestante(t, c.ahora)}</p>
        {c.datos.referencias?.[t.lugar] && <p className="referencia-lugar"><IconoCirculo tipo="mapa" /> {c.datos.referencias[t.lugar]}</p>}
      </div>
      {c.datos.ubicaciones?.[t.lugar] && <ComoLlegar enlaces={enlacesComoLlegar(c.datos.ubicaciones[t.lugar])} lugar={t.lugar} />}
      <ListaReportes c={c} t={t} />
      {t.indicaciones && (
        <div>
          <span className="etiqueta">Indicaciones adicionales</span>
          <p className="indicaciones">{t.indicaciones}</p>
        </div>
      )}
      <div className="lista-personas">
        <span className="etiqueta">Responsables</span>
        {responsables.length === 0 && <p className="suave">{t.urgente ? 'Ninguno: está abierta a todo el staff disponible.' : 'Ninguno todavía.'}</p>}
        {responsables.map((u) => (
          <p key={u.id} className="companero">
            <Avatar nombre={u.nombre} foto={u.foto} tam="chico" />
            <span>{u.nombre}{!u.activo && ' (desactivado)'}{t.ejecutaPor === u.id && e === 'enEjecucion' ? ' · la está ejecutando' : t.ejecutaPor === u.id && esAtrasada(t, c.ahora) ? ' · la está terminando (atrasada)' : ''}</span>
            <a className="enlace-tel" href={`tel:${u.telefono}`}>{u.telefono}</a>
          </p>
        ))}
      </div>
      <div>
        <div className="fila separada"><span className="etiqueta">Pasos</span><span className="suave">{hechos} de {t.pasos.length}</span></div>
        <ul className="pasos-lectura">
          {t.pasos.map((p, i) => (
            <li key={i} className={p.hecho ? 'hecho' : ''}><IconoCirculo tipo={p.hecho ? 'completada' : 'noAsignado'} /> {p.texto}</li>
          ))}
        </ul>
      </div>
      {t.observaciones && (
        <div>
          <span className="etiqueta">Observaciones del staff</span>
          <p className="observacion">«{t.observaciones}»</p>
        </div>
      )}
      {t.completadaPor && <p className="suave">Completada por {nombreDe(c, t.completadaPor)}.</p>}
      {t.completadaAntesPor && <p className="suave">Antes de reabrirla la había completado {nombreDe(c, t.completadaAntesPor)}.</p>}
      {e !== 'completada' && (
        <div className="acciones-detalle">
          <button className="boton primario presionable" disabled={!edicion.ok || !c.conectado} onClick={onEditar}>
            {e === 'vencida' ? 'Cambiar fecha o reasignar' : 'Editar'}
          </button>
          <button className="boton peligro presionable" disabled={!borrado.ok || !c.conectado} onClick={() => setModo('eliminar')}>Eliminar</button>
          {!edicion.ok && <p className="suave centrado" role="status">{edicion.motivo}</p>}
          {!c.conectado && <p className="suave centrado">Sin conexión: no se puede guardar.</p>}
        </div>
      )}
      {e === 'completada' && (
        <div className="acciones-detalle">
          <p className="suave">Las completadas no se editan ni se borran: quedan como registro. Si quedó mal hecha, puedes reabrirla.</p>
          <button className="boton secundario presionable" disabled={!puedeReabrir(t).ok || !c.conectado} onClick={() => setModo('reabrir')}>Reabrir</button>
        </div>
      )}
    </div>
  )
}

// R30, N-18, S-28: reabrir una completada con fecha nueva y aclaración opcional.
function FormReabrir({ c, t, onCancelar, onReabierta }: { c: Comun; t: Tarea; onCancelar: () => void; onReabierta: () => void }) {
  const [vence, setVence] = useState(() => aLocal(new Date(c.ahora + 3 * 3600000)))
  const [aclaracion, setAclaracion] = useState('')
  const [intento, setIntento] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const fecha = new Date(vence)
  const iso = Number.isNaN(fecha.getTime()) ? '' : fecha.toISOString()
  const activo = (id: string) => c.datos.usuarios.some((u) => u.id === id && u.activo)
  const r = reabrir(t, iso, aclaracion, c.ahora, activo)
  // R5 y R29 como en el formulario: avisan, no bloquean.
  const responsables = c.datos.usuarios.filter((u) => r.tarea.responsables.includes(u.id))
  const noDisponibles = iso ? responsables.filter((u) => !disponiblesPara([u], iso).length) : []
  const choques = iso ? responsables.flatMap((u) => {
    const otra = choqueDeHora(c.datos.tareas, u.id, iso, c.ahora, t.id)
    return otra ? [`${u.nombre} ya tiene «${otra.titulo}» a esa hora.`] : []
  }) : []
  const salen = t.responsables.filter((id) => !activo(id)).map((id) => nombreDe(c, id))
  const enviar = async () => {
    setIntento(true)
    if (!r.ok) return
    setGuardando(true)
    const hecho = await accion(c, servicio.reabrirTarea(t.id, iso, aclaracion))
    setGuardando(false)
    if (hecho) { reflejarTarea(c, r.tarea); onReabierta() }
  }
  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); void enviar() }}>
      <p><strong>«{t.titulo}»</strong> vuelve a pendiente con los mismos responsables y todos los pasos desmarcados.</p>
      <p className="suave">Las observaciones del staff se conservan y la tarjeta lleva la marca «Reabierta».</p>
      {salen.length > 0 && <Aviso tipo="atencion" icono="atencion">Salen de la tarea porque están desactivados: {salen.join(', ')}.</Aviso>}
      {responsables.length === 0 && !t.urgente && <Aviso tipo="atencion" icono="atencion">Queda sin responsables. Asígnala después con «Editar».</Aviso>}
      <Campo id="reabrir-vence" etiqueta="Nueva fecha y hora límite" tipo="datetime-local" valor={vence} onCambiar={setVence}
        error={intento && !r.ok && /fecha/.test(r.motivo) ? r.motivo : ''} />
      <div className="campo">
        <label htmlFor="aclaracion">Aclaración para el staff (opcional)</label>
        <textarea id="aclaracion" rows={3} maxLength={1000} value={aclaracion} onChange={(e) => setAclaracion(e.target.value)} />
        <p className="suave ayuda">Se agrega a las indicaciones de la tarea.</p>
      </div>
      {noDisponibles.length > 0 && <Aviso tipo="atencion" icono="atencion">No están disponibles a esa hora: {noDisponibles.map((u) => u.nombre).join(', ')}.</Aviso>}
      {choques.map((txt) => <Aviso key={txt} tipo="atencion" icono="atencion">{txt}</Aviso>)}
      {intento && !r.ok && !/fecha/.test(r.motivo) && <Aviso tipo="error" icono="error">{r.motivo}</Aviso>}
      <button className="boton primario presionable" type="submit" disabled={guardando || !c.conectado}>
        {guardando ? <><IconoCirculo tipo="cargando" /> Reabriendo…</> : 'Reabrir tarea'}
      </button>
      <button type="button" className="boton secundario presionable" onClick={onCancelar}>Cancelar</button>
    </form>
  )
}

const OTRO = '__otro__' // valor interno de la opción «Otro» del selector de lugar

function aLocal(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

// Crear (tarea vacía) o editar una existente. Mientras se edita, la tarea queda marcada «en edición».
function FormTarea({ c, tarea, onGuardada }: { c: Comun; tarea?: Tarea; onGuardada: (t: Tarea) => void }) {
  const editando = !!tarea
  const [idNueva] = useState(() => crypto.randomUUID()) // el mismo id en cada intento: reintentar no duplica la tarea
  const [titulo, setTitulo] = useState(tarea?.titulo ?? '')
  const [lugar, setLugar] = useState(tarea?.lugar ?? c.datos.lugares[0] ?? '')
  const [otroLugar, setOtroLugar] = useState('') // N-14: nombre escrito cuando se elige «Otro»
  const [indicaciones, setIndicaciones] = useState(tarea?.indicaciones ?? '')
  const [busqueda, setBusqueda] = useState('') // N-15
  const [vence, setVence] = useState(() => {
    const base = tarea ? new Date(tarea.vence) : new Date(c.ahora + 3 * 3600000)
    return aLocal(base.getTime() > c.ahora ? base : new Date(c.ahora + 3600000))
  })
  const [pasos, setPasos] = useState<Paso[]>(tarea?.pasos ?? [{ texto: '', hecho: false }])
  const [resp, setResp] = useState<string[]>(tarea?.responsables ?? [])
  const [urgente, setUrgente] = useState(tarea?.urgente ?? false)
  const [prioridad, setPrioridad] = useState<Prioridad>(tarea?.prioridad ?? 'normal') // H-54.a
  const [intento, setIntento] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const yo = c.usuario.id
  const idTarea = tarea?.id
  const [sinCandado, setSinCandado] = useState(false)
  const { recargar } = c

  // R13: al abrir, la base de datos entrega el candado de edición o dice quién lo tiene. Al cerrar, lo suelta.
  useEffect(() => {
    if (!idTarea) return
    let vivo = true
    servicio.tomarEdicion(idTarea)
      .then(() => { if (vivo) void recargar() })
      .catch((e: unknown) => { if (vivo) { setSinCandado(true); setError(e instanceof Error ? e.message : 'No se pudo abrir para editar.') } })
    return () => { vivo = false; void servicio.soltarEdicion(idTarea).then(() => recargar()) }
  }, [idTarea, recargar])

  const fecha = new Date(vence)
  const fechaValida = !!vence && !Number.isNaN(fecha.getTime())
  const venceIso = fechaValida ? fecha.toISOString() : ''
  const pasosValidos = pasos.map((p) => ({ ...p, texto: p.texto.trim() })).filter((p) => p.texto)
  const disponibles = fechaValida ? disponiblesPara(c.datos.usuarios, venceIso) : []
  const noDisponibles = resp.filter((id) => !disponibles.some((u) => u.id === id))
  const candidatos = [...disponibles, ...c.datos.usuarios.filter((u) => noDisponibles.includes(u.id))]
  const esOtro = lugar === OTRO
  const lugarResuelto = esOtro ? resolverLugar(c.datos.lugares, otroLugar) : null
  const errLugar = intento && lugarResuelto && !lugarResuelto.ok ? lugarResuelto.motivo : ''
  const indicacionesOk = validarIndicaciones(indicaciones)
  const errIndicaciones = intento && !indicacionesOk.ok ? indicacionesOk.motivo : ''
  const visibles = buscarPorNombre(candidatos, busqueda)
  const errTitulo = intento && !titulo.trim() ? 'Escribe un título.' : ''
  const errPasos = intento && pasosValidos.length === 0 ? 'Agrega al menos un paso.' : ''
  const errFecha = intento && (!fechaValida || fecha.getTime() <= c.ahora) ? 'Elige una fecha y hora futuras.' : ''
  const errResp = intento && noDisponibles.length ? 'Quita a quien no está disponible a esa hora, o cambia la hora.' : ''
  const choques = fechaValida ? resp.map((id) => ({ id, otra: choqueDeHora(c.datos.tareas, id, venceIso, c.ahora, tarea?.id) })).filter((x) => x.otra) : []

  const guardar = async () => {
    setIntento(true); setError('')
    if (!titulo.trim() || pasosValidos.length === 0 || !fechaValida || fecha.getTime() <= c.ahora || noDisponibles.length) return
    if ((lugarResuelto && !lugarResuelto.ok) || !indicacionesOk.ok) return
    const lugarFinal = lugarResuelto ? lugarResuelto.lugar : lugar
    const cambios = { titulo: titulo.trim(), lugar: lugarFinal, vence: venceIso, pasos: pasosValidos, responsables: resp, urgente, prioridad, indicaciones: indicacionesOk.texto }
    let guardada: Tarea
    if (tarea) {
      // R12: si mientras editaba alguien empezó a ejecutarla, ya no se puede guardar.
      const actual = c.datos.tareas.find((x) => x.id === tarea.id)
      const p = actual ? puedeEditar(actual, c.ahora, yo) : { ok: false, motivo: 'La tarea ya no existe.' }
      if (!actual || !p.ok) { setError(p.motivo); return }
      guardada = aplicarEdicion(actual, cambios, c.ahora)
    } else {
      guardada = { id: idNueva, ...cambios, ejecutaPor: null, completadaPor: null, indicaciones: indicacionesOk.texto, observaciones: '', eliminada: false, enEdicionPor: null }
    }
    setGuardando(true)
    const hecho = await accion(c, servicio.guardarTarea(guardada))
    if (!hecho) { setGuardando(false); return }
    onGuardada(guardada)
  }

  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); void guardar() }}>
      {editando && <p className="suave">Mientras editas, los demás administradores la ven «en edición» y no la pueden cambiar.</p>}
      {error && <Aviso tipo="error" icono="error">{error}</Aviso>}
      <Campo id="titulo" etiqueta="Título" valor={titulo} onCambiar={setTitulo} error={errTitulo} />
      <div className="campo">
        <label htmlFor="lugar">Lugar</label>
        <select id="lugar" value={lugar} onChange={(e) => setLugar(e.target.value)}>
          {(c.datos.lugares.includes(lugar) || esOtro ? c.datos.lugares : [lugar, ...c.datos.lugares]).map((l) => <option key={l}>{l}</option>)}
          <option value={OTRO}>Otro…</option>
        </select>
        {!esOtro && <p className="suave ayuda">Si no está en la lista, elige «Otro».</p>}
      </div>
      {esOtro && (
        <Campo id="otro-lugar" etiqueta="Nombre del lugar" valor={otroLugar} onCambiar={setOtroLugar} error={errLugar} autoFocus maxLength={60} />
      )}
      {esOtro && lugarResuelto?.ok && lugarResuelto.nuevo && <p className="suave ayuda">Queda guardado en la lista de lugares.</p>}
      <Campo id="vence" etiqueta="Vence" tipo="datetime-local" valor={vence} onCambiar={setVence} error={errFecha} />
      <div>
        <span className="etiqueta">Pasos del checklist</span>
        {pasos.map((p, i) => (
          <div key={i} className="paso-nuevo entra">
            <span className={`numero ${p.hecho ? 'hecho' : ''}`} aria-hidden="true">{p.hecho ? <IconoCirculo tipo="completada" /> : i + 1}</span>
            <input type="text" aria-label={`Paso ${i + 1}${p.hecho ? ', ya marcado' : ''}`} value={p.texto} readOnly={p.hecho}
              aria-describedby={errPasos ? 'e-pasos' : undefined}
              onChange={(e) => setPasos(pasos.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)))} />
            {!p.hecho && pasos.length > 1 && (
              <button type="button" className="boton-icono" aria-label={`Quitar el paso ${i + 1}`} onClick={() => setPasos(pasos.filter((_, j) => j !== i))}>
                <IconoCirculo tipo="cerrar" />
              </button>
            )}
          </div>
        ))}
        {pasos.some((p) => p.hecho) && <p className="suave ayuda">Los pasos ya marcados se conservan.</p>}
        {errPasos && <p id="e-pasos" className="error-campo">{errPasos}</p>}
        <button type="button" className="boton secundario presionable" onClick={() => setPasos([...pasos, { texto: '', hecho: false }])}>Agregar paso</button>
      </div>
      <div className="campo">
        <label htmlFor="indicaciones">Indicaciones adicionales (opcional)</label>
        <textarea id="indicaciones" rows={3} maxLength={1000} value={indicaciones} onChange={(e) => setIndicaciones(e.target.value)}
          aria-describedby={errIndicaciones ? 'e-indicaciones' : undefined} aria-invalid={!!errIndicaciones} />
        <p className="suave ayuda">Para algo que no es un paso. El staff lo ve arriba de los pasos.</p>
        {errIndicaciones && <p id="e-indicaciones" className="error-campo">{errIndicaciones}</p>}
      </div>
      <fieldset className="grupo-campos">
        <legend className="etiqueta">Responsables (opcional)</legend>
        <p className="suave">Solo aparece el staff disponible el día y la hora en que vence.</p>
        {candidatos.length === 0 && <Aviso tipo="atencion" icono="atencion">Nadie está disponible a esa hora. Puedes guardarla sin asignar o cambiar la hora.</Aviso>}
        {candidatos.length > 0 && (
          <div className="campo">
            <label htmlFor="buscar-resp">Buscar por nombre</label>
            <input id="buscar-resp" type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} autoComplete="off"
              onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }} /> {/* Enter no debe guardar la tarea */}
            <p className="suave ayuda" role="status">{resp.length} {resp.length === 1 ? 'elegido' : 'elegidos'}</p>
          </div>
        )}
        {candidatos.length > 0 && visibles.length === 0 && <Aviso tipo="atencion" icono="atencion">Nadie coincide con la búsqueda.</Aviso>}
        <div className="resumen envuelve">
          {visibles.map((u) => (
            <label key={u.id} className={`chip seleccionable presionable ${noDisponibles.includes(u.id) ? 'no-disponible' : ''}`}>
              <input type="checkbox" checked={resp.includes(u.id)}
                onChange={() => setResp(resp.includes(u.id) ? resp.filter((x) => x !== u.id) : [...resp, u.id])} />
              <Avatar nombre={u.nombre} foto={u.foto} tam="chico" />
              {u.nombre}
            </label>
          ))}
        </div>
        {noDisponibles.map((id) => (
          <Aviso key={id} tipo="atencion" icono="atencion">{nombreDe(c, id)} no está disponible a esa hora.</Aviso>
        ))}
        {errResp && <p className="error-campo">{errResp}</p>}
        {choques.map(({ id, otra }) => (
          <Aviso key={id} tipo="atencion" icono="atencion">
            {nombreDe(c, id)} ya tiene «{otra!.titulo}», que vence a la misma hora.
          </Aviso>
        ))}
      </fieldset>
      <fieldset className="grupo-campos">
        <legend className="etiqueta">Prioridad</legend>
        <div className="segmentos">
          {PRIORIDADES.map((p) => (
            <label key={p} className="segmento">
              <input type="radio" name="prioridad" checked={prioridad === p} onChange={() => setPrioridad(p)} />
              <span>{TEXTO_PRIORIDAD[p]}</span>
            </label>
          ))}
        </div>
        <p className="suave ayuda">La alta lleva marca y se puede filtrar en el tablero. No cambia el orden por vencimiento.</p>
      </fieldset>
      <label className="opcion">
        <input type="checkbox" checked={urgente} onChange={(e) => setUrgente(e.target.checked)} />
        Urgente (sin responsables queda abierta a todo el staff)
      </label>
      <button className="boton primario presionable" type="submit" disabled={!c.conectado || guardando || sinCandado}>
        {guardando ? <><IconoCirculo tipo="cargando" /> Guardando…</> : editando ? 'Guardar cambios' : 'Guardar tarea'}
      </button>
      {!c.conectado && <p className="suave">Sin conexión: no se puede guardar.</p>}
    </form>
  )
}
