import { useRef, useState } from 'react'
import {
  esAtrasada, estadoDe, esPorVencer, marcarPaso, puedeDesmarcar, puedeFinalizar, puedeFinalizarComo, puedeMarcar, tareasVisiblesAlStaff, textoRestante, type Tarea,
} from '../dominio/tareas'
import { ComoLlegar, Insignia, Marca, MarcaPrioridad, TarjetaTarea, formatoHora } from '../componentes/Basicos'
import { Buscador, SinResultados } from '../componentes/Buscador'
import { reportesDe } from '../dominio/reportes'
import { ListaReportes, ReportarProblema } from './Reportes'
import { agruparPorTiempo, buscarTareas, enlacesComoLlegar, TITULO_TIEMPO } from '../dominio/organizar'
import { IconoCirculo, type Icono } from '../componentes/iconos'
import { Hoja } from '../componentes/Hoja'
import { escalon, ms, useFueraDeVista } from '../componentes/movimiento'
import { accion, reflejarTarea, AvisosSuperiores, Avatar, EncabezadoCompacto, EstadoVacio, nombreDe, Titulo, type Comun } from './comunes'
import * as servicio from '../datos/servicio'
import { indiceSiguientePaso, mostrarFinalizar, queHacerSi, siguienteAccion } from '../dominio/guia'
import { BotonAyuda, TarjetaAhora, useAyuda } from './Orientacion'
import { Marco, PantallaPush } from './Marco'
import { Perfil } from './Perfil'

type Filtro = 'todas' | 'porVencer' | 'enEjecucion' | 'pendientes' | 'vencidas'
// H-50: cada filtro con el icono y el color de su estado.
const FILTROS: { id: Filtro; nombre: string; icono: Icono; clase: string; cumple: (t: Tarea, ahora: number) => boolean }[] = [
  { id: 'todas', nombre: 'Mostrar todas', icono: 'misTareas', clase: 'g-todas', cumple: () => true },
  { id: 'porVencer', nombre: 'Por vencer', icono: 'porVencer', clase: 'g-porVencer', cumple: (t, a) => esPorVencer(t, a) },
  { id: 'enEjecucion', nombre: 'En ejecución', icono: 'enEjecucion', clase: 'g-enEjecucion', cumple: (t, a) => estadoDe(t, a) === 'enEjecucion' },
  { id: 'pendientes', nombre: 'Pendientes', icono: 'pendiente', clase: 'g-pendientes', cumple: (t, a) => estadoDe(t, a) === 'pendiente' },
  { id: 'vencidas', nombre: 'Vencidas y atrasadas', icono: 'vencida', clase: 'g-vencidas', cumple: (t, a) => estadoDe(t, a) === 'vencida' },
]

export function VistaStaff({ c }: { c: Comun }) {
  const [pestana, setPestana] = useState('tareas')
  const [abierta, setAbierta] = useState<string | null>(null)
  const [saliendo, setSaliendo] = useState(false)
  const [despedida, setDespedida] = useState<string | null>(null)
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const ayuda = useAyuda('staff')
  const tareas = c.datos.tareas
  const mias = tareasVisiblesAlStaff(tareas, c.usuario.id)
  const activas = mias.filter((t) => estadoDe(t, c.ahora) !== 'completada')
  // Las atrasadas que empezó esta persona siguen por hacer (R20, S-27).
  const porHacer = activas.filter((t) => estadoDe(t, c.ahora) !== 'vencida' || (esAtrasada(t, c.ahora) && t.ejecutaPor === c.usuario.id)).length
  const historial = tareas.filter((t) => t.completadaPor === c.usuario.id) // R25
  const tarea = tareas.find((t) => t.id === abierta && !t.eliminada)

  const cerrando = useRef(false)
  const volver = (finalizada?: string) => {
    if (cerrando.current) return // H-43.b: dos toques (fondo y botón) no cierran dos veces
    cerrando.current = true
    setSaliendo(true)
    setTimeout(() => {
      setAbierta(null); setSaliendo(false); cerrando.current = false
      if (finalizada) { setDespedida(finalizada); setTimeout(() => setDespedida(null), ms('--duracion-salida') + 600) }
    }, ms('--duracion-salida'))
  }

  return (
    <Marco c={c} actual={pestana} tareasStaff={activas} sinCompactar={!!tarea}
      onPorVencer={() => {
        if (tarea) volver()
        setFiltro('porVencer'); setPestana('tareas')
        requestAnimationFrame(() => document.getElementById('lista-tareas')?.scrollIntoView({ behavior: ms('--duracion-hoja') ? 'smooth' : 'auto', block: 'start' }))
      }}
      onElegir={(p) => { setAbierta(null); setPestana(p) }}
      destinos={[
        { id: 'tareas', nombre: 'Mis tareas', icono: 'misTareas', contador: porHacer, textoContador: 'por hacer' },
        { id: 'historial', nombre: 'Historial', icono: 'historial' },
        { id: 'perfil', nombre: 'Perfil', icono: 'perfil' },
      ]}
      encima={<>
        {tarea && (
          <PantallaPush saliendo={saliendo} onVolver={() => volver()}>
            <DetalleStaff c={c} t={tarea} volver={volver} textoVolver={pestana === 'historial' ? 'Historial' : 'Mis tareas'} />
          </PantallaPush>
        )}
        {ayuda.hojas}
      </>}>
      {pestana === 'tareas' ? <MisTareas c={c} mias={mias} despedida={despedida} onAbrir={setAbierta} filtro={filtro} setFiltro={setFiltro} onAyuda={ayuda.verEstados} />
        : pestana === 'historial' ? <Historial c={c} historial={historial} onAbrir={setAbierta} />
        : <Perfil c={c} onGuia={ayuda.verGuia} onEstados={ayuda.verEstados} />}
    </Marco>
  )
}

function MisTareas({ c, mias, despedida, onAbrir, filtro, setFiltro, onAyuda }: {
  c: Comun; mias: Tarea[]; despedida: string | null; onAbrir: (id: string) => void; filtro: Filtro; setFiltro: (f: Filtro) => void; onAyuda: () => void
}) {
  const [ref, fuera] = useFueraDeVista<HTMLHeadingElement>()
  const activas = mias.filter((t) => estadoDe(t, c.ahora) !== 'completada')
  const visibles = mias.filter((t) => estadoDe(t, c.ahora) !== 'completada' || t.id === despedida)
  const filtros = FILTROS.filter((f) => f.id === 'todas' || activas.some((t) => f.cumple(t, c.ahora)))
  const actual = filtros.find((f) => f.id === filtro) ?? filtros[0]
  const [busqueda, setBusqueda] = useState('')
  const filtradas = visibles.filter((t) => t.id === despedida || actual.cumple(t, c.ahora))
  const lista = buscarTareas(filtradas, busqueda, (id) => nombreDe(c, id)) // H-55
  // H-56: con «Mostrar todas» la lista se agrupa por cuándo vence; con un filtro, va plana.
  const bloques = actual.id === 'todas' ? agruparPorTiempo(lista, c.ahora) : [{ grupo: null, tareas: lista }]
  let i = 0
  const tarjeta = (t: Tarea) => (
    <TarjetaTarea key={t.id} t={t} ahora={c.ahora} onAbrir={() => onAbrir(t.id)} estilo={escalon(i++)}
      clase={t.id === despedida ? 'sale' : ''}
      extra={<p className="suave"><span className={esPorVencer(t, c.ahora) ? 'negrita' : ''}>{textoRestante(t, c.ahora)}</span>
        {t.ejecutaPor && t.ejecutaPor !== c.usuario.id && estadoDe(t, c.ahora) === 'enEjecucion' && ` · Ejecuta: ${nombreDe(c, t.ejecutaPor)}`}</p>} />
  )
  return (
    <>
      <EncabezadoCompacto titulo="Mis tareas" fuera={fuera} />
      <Titulo texto="Mis tareas" refTitulo={ref} accion={<BotonAyuda onClick={onAyuda} />} />
      <TarjetaAhora s={siguienteAccion(c.datos.tareas, c.usuario.id, c.ahora)} onAbrir={onAbrir} />
      {activas.length > 0 && <h2 id="lista-tareas" className="subtitulo-lista">Todas tus tareas</h2>}
      {activas.length > 0 && <Buscador valor={busqueda} onCambiar={setBusqueda} resultados={lista.length} />}
      {activas.length > 0 && (
        <div className="resumen" role="group" aria-label="Filtrar mis tareas" data-recorrido="filtros">
          {filtros.map((f) => (
            <button key={f.id} className={`chip presionable ${f.clase}`} aria-pressed={actual.id === f.id} onClick={() => setFiltro(f.id)}>
              <IconoCirculo tipo={f.icono} />{f.nombre} <span className="chip-cuenta">{activas.filter((t) => f.cumple(t, c.ahora)).length}</span>
            </button>
          ))}
        </div>
      )}
      {busqueda.trim() && lista.length === 0 && <SinResultados texto={busqueda} />}
      <div key={actual.id} className="lista" data-recorrido={lista.length ? 'tareas' : undefined}>
        {bloques.map(({ grupo, tareas }) => grupo ? (
          <section key={grupo} className={`grupo-tiempo t-${grupo}`} aria-labelledby={`tiempo-${grupo}`}>
            <h3 className="grupo-tiempo-titulo" id={`tiempo-${grupo}`}>
              <span className="punto-grupo" aria-hidden="true" />{TITULO_TIEMPO[grupo]} <span className="cuenta">{tareas.length}</span>
            </h3>
            <div className="rejilla">{tareas.map(tarjeta)}</div>
          </section>
        ) : (
          <div key="plana" className="rejilla">{tareas.map(tarjeta)}</div>
        ))}
      </div>
    </>
  )
}

function Historial({ c, historial, onAbrir }: { c: Comun; historial: Tarea[]; onAbrir: (id: string) => void }) {
  const [ref, fuera] = useFueraDeVista<HTMLHeadingElement>()
  return (
    <>
      <EncabezadoCompacto titulo="Historial" fuera={fuera} />
      <Titulo texto="Historial" refTitulo={ref} />
      {historial.length === 0 && <EstadoVacio texto="Todavía no has completado tareas." />}
      <div className="lista rejilla">
        {historial.map((t, i) => <TarjetaTarea key={t.id} t={t} ahora={c.ahora} onAbrir={() => onAbrir(t.id)} estilo={escalon(i)} />)}
      </div>
    </>
  )
}

function DetalleStaff({ c, t, volver, textoVolver }: { c: Comun; t: Tarea; volver: (finalizada?: string) => void; textoVolver: string }) {
  const [confirmar, setConfirmar] = useState(false)
  const [obs, setObs] = useState(t.observaciones) // se edita aquí para que un cambio en vivo no pise lo que escribes
  const tareas = c.datos.tareas
  const e = estadoDe(t, c.ahora)
  const permiso = puedeMarcar(t, tareas, c.usuario.id, c.ahora)
  const bloqueado = !permiso.ok // H-58.a: sin conexión también se marca; se guarda en el celular
  const hechos = t.pasos.filter((p) => p.hecho).length
  const faltan = t.pasos.length - hechos
  const motivo = permiso.motivo
  const atrasada = esAtrasada(t, c.ahora)
  const finalizarOk = c.conectado && puedeFinalizarComo(t, c.usuario.id, c.ahora).ok // N-17: R11 no impide cerrar una atrasada completa
  const companeros = c.datos.usuarios.filter((u) => u.activo && t.responsables.includes(u.id) && u.id !== c.usuario.id) // R26
  const activas = tareasVisiblesAlStaff(tareas, c.usuario.id).filter((x) => x.id === t.id)
  const sigue = bloqueado || e === 'completada' ? -1 : indiceSiguientePaso(t) // H-37.a
  const finalizarPermiso = puedeFinalizarComo(t, c.usuario.id, c.ahora)
  const queHacer = queHacerSi(motivo, finalizarPermiso.ok) // H-37.c

  return (
    <>
      <header className="franja">
        <button className="boton-volver" onClick={() => volver()}>
          <IconoCirculo tipo="plegar" clase="flecha-volver" /> {textoVolver}
        </button>
        <small>{c.usuario.nombre}</small>
      </header>
      <div className="contenido">
        <AvisosSuperiores c={c} tareasStaff={activas} />
        <div className="tarjeta entra" style={escalon(0)}>
          <div className="fila"><Insignia estado={e} />{atrasada && <Marca tipo="atrasada" />}{!!t.reabiertaVeces && e !== 'completada' && <Marca tipo="reabierta" />}{t.urgente && <Marca tipo="urgente" />}<MarcaPrioridad t={t} ahora={c.ahora} conBaja /></div>
          <h1 className="titulo-detalle">{t.titulo}</h1>
          <p className="suave">{t.lugar} · {formatoHora(t.vence)}</p>
          {c.datos.referencias?.[t.lugar] && <p className="referencia-lugar"><IconoCirculo tipo="mapa" /> {c.datos.referencias[t.lugar]}</p>}
          {c.datos.ubicaciones?.[t.lugar] && e !== 'completada' && <ComoLlegar enlaces={enlacesComoLlegar(c.datos.ubicaciones[t.lugar])} lugar={t.lugar} />}
          <p className={`contador-tiempo ${esPorVencer(t, c.ahora) ? 'negrita' : 'suave'}`}><IconoCirculo tipo="porVencer" /> {textoRestante(t, c.ahora)}</p>
          {atrasada && t.ejecutaPor === c.usuario.id && <p className="suave">Venció, pero como ya la empezaste la puedes terminar.</p>}
          {t.ejecutaPor && t.ejecutaPor !== c.usuario.id && (e === 'enEjecucion' || atrasada) && <p className="suave">Ejecuta: {nombreDe(c, t.ejecutaPor)}</p>}
          {companeros.map((u) => (
            <p key={u.id} className="suave companero">
              <Avatar nombre={u.nombre} foto={u.foto} tam="chico" />
              Con {u.nombre}: <a className="enlace-tel" href={`tel:${u.telefono}`}>{u.telefono}</a>
            </p>
          ))}
        </div>

        {t.indicaciones && (
          <div className="tarjeta entra" style={escalon(1)}>
            <h2>Indicaciones</h2>
            <p className="indicaciones">{t.indicaciones}</p>
          </div>
        )}
        <div className="tarjeta entra" style={escalon(1)}>
          <div className="fila separada"><h2>Pasos</h2><span className="suave">{hechos} de {t.pasos.length} pasos</span></div>
          <div className="progreso" role="progressbar" aria-label="Avance de pasos" aria-valuemin={0} aria-valuemax={t.pasos.length} aria-valuenow={hechos}>
            <div style={{ transform: `scaleX(${t.pasos.length ? hechos / t.pasos.length : 0})` }} />
          </div>
          {bloqueado && e !== 'completada' && (
            <div className="motivo" role="status">
              <IconoCirculo tipo="atencion" />
              <div>
                <p className="negrita">{motivo}</p>
                {queHacer && <p className="suave">{queHacer}</p>}
              </div>
            </div>
          )}
          {!bloqueado && atrasada && hechos === 1 && <p className="suave">Está atrasada: el paso marcado no se puede desmarcar, porque ya no la podrías terminar.</p>}
          <div>
            {t.pasos.map((p, i) => (
              <label key={i} className={`paso ${bloqueado || e === 'completada' || !puedeDesmarcar(t, i, c.ahora) ? 'off' : ''} ${p.hecho ? 'hecho' : ''} ${i === sigue ? 'siguiente' : ''}`}>
                <input type="checkbox" checked={p.hecho} disabled={bloqueado || e === 'completada' || !puedeDesmarcar(t, i, c.ahora)}
                  onChange={() => {
                    const paso = t.pasos[i]
                    if (paso.id) c.encolar({ tipo: 'paso', tareaId: t.id, pasoId: paso.id, hecho: !paso.hecho, antes: paso.hecho })
                    reflejarTarea(c, marcarPaso(t, i, c.usuario.id))
                  }} />
                <span className="casilla" aria-hidden="true">
                  {p.hecho && <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path className="visto" d="M2.5 7.4l3 3 6-6.4" /></svg>}
                </span>
                <span className="paso-texto">{p.texto}</span>
                {i === sigue && <span className="marca-sigue">Sigue</span>}
              </label>
            ))}
          </div>
        </div>

        {e !== 'completada' && (
          <div className="entra" style={escalon(2)}>
            <label htmlFor="obs">Observaciones (opcional)</label>
            <textarea id="obs" rows={3} value={obs} disabled={(e === 'vencida' && !(atrasada && t.ejecutaPor === c.usuario.id)) || (!!t.ejecutaPor && t.ejecutaPor !== c.usuario.id)} maxLength={2000}
              placeholder="Algo que el administrador deba saber"
              onChange={(ev) => setObs(ev.target.value)}
              onBlur={() => {
                if (obs === t.observaciones) return
                c.encolar({ tipo: 'observaciones', tareaId: t.id, texto: obs, antes: t.observaciones })
                reflejarTarea(c, { ...t, observaciones: obs })
              }} />
            <p className="suave ayuda">{t.reabiertaVeces && t.observaciones ? 'Trae lo que se anotó antes de reabrirla: agrega lo tuyo sin borrarlo.' : 'El administrador la ve en el tablero.'}</p>
          </div>
        )}
        {mostrarFinalizar(t, tareas, c.usuario.id, c.ahora, c.conectado) && ( // H-37.c: si no puede hacer nada con ella, basta el motivo
          <div className="accion-fija">
            <button className="boton primario presionable" disabled={!finalizarOk} onClick={() => setConfirmar(true)}>
              {!puedeFinalizar(t) ? (faltan === 1 ? 'Falta 1 paso para finalizar' : `Faltan ${faltan} pasos para finalizar`)
                : !c.conectado ? 'Para finalizar necesitas conexión' : 'Finalizar tarea'}
            </button>
            {puedeFinalizar(t) && c.conectado && !finalizarOk && !bloqueado && <p className="suave centrado">{finalizarPermiso.motivo}</p>}
          </div>
        )}
        {reportesDe(c.datos.reportes, t.id).length > 0 && (
          <div className="entra" style={escalon(3)}>
            <ListaReportes c={c} t={t} />
          </div>
        )}
        <ReportarProblema c={c} t={t} />
        {e === 'completada' && t.completadaPor && <p className="suave centrado">Completada por {nombreDe(c, t.completadaPor)}.</p>}
        {e === 'completada' && t.observaciones && <div className="tarjeta"><h2>Observaciones</h2><p>{t.observaciones}</p></div>}
      </div>
      {confirmar && (
        <Hoja titulo="¿Finalizar la tarea?" onCerrar={() => setConfirmar(false)}>
          {(cerrar) => (
            <div className="confirmacion">
              <p>Pasa a tu historial. Si quedó algo mal, solo un administrador la puede reabrir.</p>
              <button className="boton primario presionable" onClick={() => cerrar(async () => {
                // H-58.e: primero se envía lo pendiente (pasos y notas), después se finaliza.
                if (await c.enviar() > 0) { c.avisar('Todavía hay cambios sin enviar. Espera un momento y vuelve a intentar.', 'error'); return }
                const hecho = await accion(c, servicio.finalizarTarea(t.id, obs), 'Tarea finalizada. ¡Buen trabajo!')
                if (hecho) setTimeout(() => volver(t.id), 700)
              })}>Sí, finalizar</button>
              <button className="boton secundario presionable" onClick={() => cerrar()}>Cancelar</button>
            </div>
          )}
        </Hoja>
      )}
    </>
  )
}
