import { createContext, useCallback, useContext, useEffect, useRef, useState, type PointerEvent as EventoPuntero, type ReactNode, type RefObject } from 'react'
import {
  choqueDeHora, estaBloqueada, estadoDe, esPorVencer, finalizar, gruposTablero, marcarPaso,
  ORDEN_GRUPOS, puedeFinalizar, puedeMarcar, tareasVisiblesAlStaff, textoRestante,
  LUGARES, type Estado, type Grupo, type Tarea, type Usuario,
} from './dominio/tareas'
import { tareasIniciales, USUARIOS } from './datos/semilla'
import { Aviso, Insignia, Marca, TarjetaTarea, formatoHora, nombreEstado } from './componentes/Basicos'
import { IconoCirculo } from './componentes/iconos'
import { Hoja } from './componentes/Hoja'
import { BarraInferior } from './componentes/BarraInferior'
import { AvisoSuperior, type AvisoFlotante } from './componentes/AvisoSuperior'
import { Plegable } from './componentes/Plegable'
import { escalon, ms, useCuenta, useFueraDeVista } from './componentes/movimiento'

const CLAVE = 'i2h-prototipo-tareas'
type Tema = 'auto' | 'claro' | 'oscuro'
type Fase = 'arranque' | 'bienvenida' | 'cargando' | 'app'

function leerTareas(): Tarea[] {
  try {
    const g = localStorage.getItem(CLAVE)
    if (g) return JSON.parse(g) as Tarea[]
  } catch { /* sin almacenamiento: se usan los datos de ejemplo */ }
  return tareasIniciales(Date.now())
}

function leerTema(): Tema {
  try { return (localStorage.getItem('i2h-tema') as Tema) || 'auto' } catch { return 'auto' }
}

function useAhora() {
  const [ahora, setAhora] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), 20000)
    return () => clearInterval(id)
  }, [])
  return ahora
}

function useConexion() {
  const [en, setEn] = useState(navigator.onLine)
  useEffect(() => {
    const a = () => setEn(true), b = () => setEn(false)
    window.addEventListener('online', a); window.addEventListener('offline', b)
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b) }
  }, [])
  return en
}

const iniciales = (nombre: string) => nombre.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
const nombreDe = (id: string | null) => USUARIOS.find((u) => u.id === id)?.nombre

export function App() {
  const [tareas, setTareas] = useState<Tarea[]>(leerTareas)
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [tema, setTema] = useState<Tema>(leerTema)
  const [fase, setFase] = useState<Fase>('arranque')
  const [aviso, setAviso] = useState<AvisoFlotante | null>(null)
  const ahora = useAhora()
  const conectado = useConexion()

  // Pantalla de arranque con el logo (§7.16). Con movimiento reducido pasa directo.
  useEffect(() => {
    const id = setTimeout(() => setFase('bienvenida'), ms('--duracion-hoja') * 3)
    return () => clearTimeout(id)
  }, [])
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(tareas)) } catch { /* ignorar */ } }, [tareas])
  useEffect(() => {
    if (tema === 'auto') document.documentElement.removeAttribute('data-tema')
    else document.documentElement.setAttribute('data-tema', tema)
    try { localStorage.setItem('i2h-tema', tema) } catch { /* ignorar */ }
  }, [tema])

  const avisar = useCallback((texto: string, tipo: AvisoFlotante['tipo'] = 'exito') => setAviso({ id: Date.now(), texto, tipo }), [])
  const quitarAviso = useCallback(() => setAviso(null), [])
  const actualizar = (t: Tarea) => setTareas((ts) => ts.map((x) => (x.id === t.id ? t : x)))
  const reiniciar = () => { setTareas(tareasIniciales(Date.now())); avisar('Datos de ejemplo reiniciados.') }
  const entrar = (u: Usuario) => {
    setUsuario(u); setFase('cargando')
    setTimeout(() => setFase('app'), 450)
  }

  let pantalla: ReactNode
  if (fase === 'arranque') pantalla = <Arranque />
  else if (fase === 'bienvenida' || !usuario) pantalla = <Bienvenida tareas={tareas} onEntrar={entrar} />
  else if (fase === 'cargando') pantalla = <Cargando nombre={usuario.nombre} />
  else {
    const comun = { tareas, ahora, conectado, usuario, tema, setTema, avisar, reiniciar, salir: () => { setUsuario(null); setFase('bienvenida') } }
    pantalla = usuario.perfil === 'staff'
      ? <VistaStaff {...comun} actualizar={actualizar} />
      : <VistaAdmin {...comun} agregar={(t) => setTareas((ts) => [...ts, t])} />
  }
  return (
    <>
      {pantalla}
      {aviso && <AvisoSuperior aviso={aviso} onIr={quitarAviso} />}
    </>
  )
}

interface Comun {
  tareas: Tarea[]; ahora: number; conectado: boolean; usuario: Usuario
  tema: Tema; setTema: (t: Tema) => void; salir: () => void; reiniciar: () => void
  avisar: (texto: string, tipo?: AvisoFlotante['tipo']) => void
}

/* ---------- ARRANQUE, BIENVENIDA Y CARGA ---------- */

function Logo({ grande = false }: { grande?: boolean }) {
  return <span className={`logo ${grande ? 'logo-grande' : ''}`}>Interact<b>2</b>Hack</span>
}

function Arranque() {
  return <div className="arranque" aria-label="Cargando Staff Interact2Hack"><Logo grande /></div>
}

const EJEMPLOS: { estado: Estado; titulo: string; lugar: string }[] = [
  { estado: 'enEjecucion', titulo: 'Revisar luces y sonido', lugar: 'Teatro Calderón de la Barca' },
  { estado: 'pendiente', titulo: 'Armar el registro de asistentes', lugar: 'Casa Blanca' },
  { estado: 'noAsignado', titulo: 'Decorar el patio', lugar: 'Patio del Da Vinci' },
  { estado: 'vencida', titulo: 'Entregar camisetas del staff', lugar: 'Salón Azul' },
  { estado: 'completada', titulo: 'Probar el proyector', lugar: 'Salón Azul' },
]

function Bienvenida({ tareas, onEntrar }: { tareas: Tarea[]; onEntrar: (u: Usuario) => void }) {
  const [elegir, setElegir] = useState(false)
  const [cargando, setCargando] = useState<string | null>(null)
  const ir = (u: Usuario) => { setCargando(u.id); setTimeout(() => onEntrar(u), 650) }
  return (
    <div className="bienvenida">
      <div className="bienvenida-arriba">
        <Logo grande />
        <p className="bienvenida-frase">Las tareas del staff, claras y a tiempo.</p>
      </div>
      <div className="pila" aria-hidden="true">
        {EJEMPLOS.map((x, i) => (
          <div key={x.titulo} className="mini-tarjeta" style={escalon(i)}>
            <Insignia estado={x.estado} />
            <strong>{x.titulo}</strong>
            <small>{x.lugar}</small>
          </div>
        ))}
      </div>
      <div className="bienvenida-acciones">
        <button className="boton blanco presionable" disabled={!!cargando} onClick={() => setElegir(true)}>Entrar como staff</button>
        <button className="boton contorno-claro presionable" disabled={!!cargando} onClick={() => ir(USUARIOS[0])}>
          {cargando === 'admin' ? <><IconoCirculo tipo="cargando" /> Entrando…</> : 'Entrar como administrador'}
        </button>
        <p className="bienvenida-nota">Prototipo con datos de ejemplo. El inicio de sesión real se conecta después.</p>
      </div>
      {elegir && (
        <Hoja titulo="¿Con quién quieres probar?" onCerrar={() => setElegir(false)}>
          <div className="lista-usuarios">
            {USUARIOS.filter((u) => u.perfil === 'staff').map((u, i) => {
              const n = tareasVisiblesAlStaff(tareas, u.id).filter((t) => !t.completadaPor).length
              return (
                <button key={u.id} className="fila-usuario presionable entra" style={escalon(i)} disabled={!!cargando} onClick={() => ir(u)}>
                  <span className="avatar" aria-hidden="true">{iniciales(u.nombre)}</span>
                  <span className="fila-usuario-texto"><strong>{u.nombre}</strong><small>{n} {n === 1 ? 'tarea' : 'tareas'} por hacer</small></span>
                  {cargando === u.id && <IconoCirculo tipo="cargando" />}
                </button>
              )
            })}
          </div>
        </Hoja>
      )}
    </div>
  )
}

function Cargando({ nombre }: { nombre: string }) {
  return (
    <div className="app" aria-busy="true">
      <Franja titulo="" compacto={false} nombre={nombre} />
      <main className="contenido">
        <div className="esqueleto titulo" /><div className="esqueleto" /><div className="esqueleto" /><div className="esqueleto" />
      </main>
    </div>
  )
}

/* ---------- PIEZAS COMUNES ---------- */

function Franja({ titulo, compacto, nombre }: { titulo: string; compacto: boolean; nombre: string }) {
  return (
    <header className="franja">
      <Logo />
      <span className="franja-derecha">
        <span className={`franja-titulo ${compacto ? 'visible' : ''}`} aria-hidden={!compacto}>{titulo}</span>
        <small className={compacto ? 'oculto' : ''}>{nombre}</small>
      </span>
    </header>
  )
}

function Titulo({ texto, refTitulo, children }: { texto: string; refTitulo: RefObject<HTMLHeadingElement | null>; children?: ReactNode }) {
  return (
    <div className="encabezado">
      <h1 ref={refTitulo}>{texto}</h1>
      {children}
    </div>
  )
}

function EstadoVacio({ texto }: { texto: string }) {
  return (
    <div className="vacio entra">
      <svg width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <circle cx="48" cy="48" r="44" strokeDasharray="4 6" />
        <circle cx="48" cy="48" r="30" />
        <path d="M38 48.5l7 7 13-14" strokeLinecap="round" />
      </svg>
      <p>{texto}</p>
    </div>
  )
}

function AvisosSuperiores({ c, tareasStaff }: { c: Comun; tareasStaff?: Tarea[] }) {
  const porVencer = (tareasStaff ?? []).filter((t) => esPorVencer(t, c.ahora))
  return (
    <>
      {!c.conectado && <Aviso tipo="sin-conexion" icono="sinConexion">Sin conexión a internet. No puedes marcar pasos ni finalizar hasta que vuelva.</Aviso>}
      {porVencer.map((t) => (
        <Aviso key={t.id} tipo="por-vencer" icono="porVencer">«{t.titulo}» vence en menos de 1 hora ({textoRestante(t, c.ahora).toLowerCase()}).</Aviso>
      ))}
    </>
  )
}

function Perfil({ c }: { c: Comun }) {
  const [ref, fuera] = useFueraDeVista<HTMLHeadingElement>()
  return (
    <>
      <EncabezadoCompacto titulo="Perfil" fuera={fuera} />
      <Titulo texto="Perfil" refTitulo={ref} />
      <div className="tarjeta perfil entra" style={escalon(0)}>
        <span className="avatar grande" aria-hidden="true">{iniciales(c.usuario.nombre)}</span>
        <div>
          <h2>{c.usuario.nombre}</h2>
          <p className="suave">{c.usuario.perfil === 'admin' ? 'Administrador' : 'Staff'} · {c.usuario.telefono}</p>
        </div>
      </div>
      <fieldset className="tarjeta entra" style={escalon(1)}>
        <legend className="etiqueta-tarjeta">Tema</legend>
        <div className="segmentos">
          {(['auto', 'claro', 'oscuro'] as Tema[]).map((t) => (
            <label key={t} className="segmento">
              <input type="radio" name="tema" checked={c.tema === t} onChange={() => c.setTema(t)} />
              <span>{t === 'auto' ? 'Automático' : t === 'claro' ? 'Claro' : 'Oscuro'}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button className="boton secundario presionable entra" style={escalon(2)} onClick={c.reiniciar}>Reiniciar datos de ejemplo</button>
      <button className="boton peligro presionable entra" style={escalon(3)} onClick={c.salir}>Cerrar sesión</button>
    </>
  )
}

// Comunica a la franja si el título salió de la vista (§7.15).
const FranjaCtx = createContext<(titulo: string, fuera: boolean) => void>(() => {})
function EncabezadoCompacto({ titulo, fuera }: { titulo: string; fuera: boolean }) {
  const avisarFranja = useContext(FranjaCtx)
  useEffect(() => { avisarFranja(titulo, fuera) }, [avisarFranja, titulo, fuera])
  return null
}
function useFranja() {
  const [estado, setEstado] = useState({ titulo: '', fuera: false })
  const set = useCallback((titulo: string, fuera: boolean) => setEstado({ titulo, fuera }), [])
  return { ...estado, set }
}

/* ---------- STAFF ---------- */

type Filtro = 'todas' | 'porVencer' | 'enEjecucion' | 'pendientes' | 'vencidas'
const FILTROS: { id: Filtro; nombre: string; cumple: (t: Tarea, ahora: number) => boolean }[] = [
  { id: 'todas', nombre: 'Todas', cumple: () => true },
  { id: 'porVencer', nombre: 'Por vencer', cumple: (t, a) => esPorVencer(t, a) },
  { id: 'enEjecucion', nombre: 'En ejecución', cumple: (t, a) => estadoDe(t, a) === 'enEjecucion' },
  { id: 'pendientes', nombre: 'Pendientes', cumple: (t, a) => estadoDe(t, a) === 'pendiente' },
  { id: 'vencidas', nombre: 'Vencidas', cumple: (t, a) => estadoDe(t, a) === 'vencida' },
]

function VistaStaff(c: Comun & { actualizar: (t: Tarea) => void }) {
  const [pestana, setPestana] = useState('tareas')
  const [abierta, setAbierta] = useState<string | null>(null)
  const [saliendo, setSaliendo] = useState(false)
  const [despedida, setDespedida] = useState<string | null>(null)
  const franja = useFranja()
  const mias = tareasVisiblesAlStaff(c.tareas, c.usuario.id)
  const activas = mias.filter((t) => estadoDe(t, c.ahora) !== 'completada')
  const porHacer = activas.filter((t) => estadoDe(t, c.ahora) !== 'vencida').length
  const historial = c.tareas.filter((t) => t.completadaPor === c.usuario.id) // R25
  const tarea = c.tareas.find((t) => t.id === abierta)

  const volver = (finalizada?: string) => {
    setSaliendo(true)
    setTimeout(() => {
      setAbierta(null); setSaliendo(false)
      if (finalizada) { setDespedida(finalizada); setTimeout(() => setDespedida(null), ms('--duracion-salida') + 600) }
    }, ms('--duracion-salida'))
  }

  return (
    <FranjaCtx.Provider value={franja.set}>
    <div className="app">
      <Franja titulo={franja.titulo} compacto={franja.fuera && !tarea} nombre={c.usuario.nombre} />
      <main className="contenido">
        <AvisosSuperiores c={c} tareasStaff={activas} />
        <div key={pestana} className="vista">
          {pestana === 'tareas' ? (
            <MisTareas c={c} mias={mias} despedida={despedida} onAbrir={setAbierta} />
          ) : pestana === 'historial' ? (
            <Historial c={c} historial={historial} onAbrir={setAbierta} />
          ) : <Perfil c={c} />}
        </div>
      </main>
      {tarea && (
        <PantallaPush saliendo={saliendo} onVolver={() => volver()}>
          <DetalleStaff c={c} t={tarea} volver={volver} textoVolver={pestana === 'historial' ? 'Historial' : 'Mis tareas'} />
        </PantallaPush>
      )}
      <BarraInferior
        actual={pestana}
        onElegir={(p) => { setAbierta(null); setPestana(p); window.scrollTo({ top: 0 }) }}
        destinos={[
          { id: 'tareas', nombre: 'Mis tareas', icono: 'misTareas', contador: porHacer, textoContador: 'por hacer' },
          { id: 'historial', nombre: 'Historial', icono: 'historial' },
          { id: 'perfil', nombre: 'Perfil', icono: 'perfil' },
        ]}
      />
    </div>
    </FranjaCtx.Provider>
  )
}

function MisTareas({ c, mias, despedida, onAbrir }: { c: Comun; mias: Tarea[]; despedida: string | null; onAbrir: (id: string) => void }) {
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [ref, fuera] = useFueraDeVista<HTMLHeadingElement>()
  const activas = mias.filter((t) => estadoDe(t, c.ahora) !== 'completada')
  const visibles = mias.filter((t) => estadoDe(t, c.ahora) !== 'completada' || t.id === despedida)
  const filtros = FILTROS.filter((f) => f.id === 'todas' || activas.some((t) => f.cumple(t, c.ahora)))
  const actual = filtros.find((f) => f.id === filtro) ?? filtros[0]
  const lista = visibles.filter((t) => t.id === despedida || actual.cumple(t, c.ahora))
  return (
    <>
      <EncabezadoCompacto titulo="Mis tareas" fuera={fuera} />
      <Titulo texto="Mis tareas" refTitulo={ref} />
      {activas.length > 0 && (
        <div className="resumen" role="group" aria-label="Filtrar mis tareas">
          {filtros.map((f) => (
            <button key={f.id} className="chip presionable" aria-pressed={actual.id === f.id} onClick={() => setFiltro(f.id)}>
              {f.nombre} <span className="chip-cuenta">{activas.filter((t) => f.cumple(t, c.ahora)).length}</span>
            </button>
          ))}
        </div>
      )}
      {activas.length === 0 && !despedida && <EstadoVacio texto="No tienes tareas asignadas por ahora." />}
      <div key={actual.id} className="lista">
        {lista.map((t, i) => (
          <TarjetaTarea key={t.id} t={t} ahora={c.ahora} onAbrir={() => onAbrir(t.id)} estilo={escalon(i)}
            clase={t.id === despedida ? 'sale' : ''}
            extra={<p className="suave"><span className={esPorVencer(t, c.ahora) ? 'negrita' : ''}>{textoRestante(t, c.ahora)}</span>
              {t.ejecutaPor && t.ejecutaPor !== c.usuario.id && estadoDe(t, c.ahora) === 'enEjecucion' && ` · Ejecuta: ${nombreDe(t.ejecutaPor)}`}</p>} />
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
      <div className="lista">
        {historial.map((t, i) => <TarjetaTarea key={t.id} t={t} ahora={c.ahora} onAbrir={() => onAbrir(t.id)} estilo={escalon(i)} />)}
      </div>
    </>
  )
}

// Detalle que entra desde la derecha y vuelve deslizando desde el borde izquierdo (§5.5).
function PantallaPush({ saliendo, onVolver, children }: { saliendo: boolean; onVolver: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const gesto = useRef<{ x0: number; dx: number } | null>(null)
  const bajar = (e: EventoPuntero) => {
    if (e.clientX - (ref.current?.getBoundingClientRect().left ?? 0) > 28) return
    gesto.current = { x0: e.clientX, dx: 0 }
    ref.current?.setPointerCapture(e.pointerId)
    ref.current?.classList.add('arrastrando')
  }
  const mover = (e: EventoPuntero) => {
    const g = gesto.current
    if (!g || !ref.current) return
    g.dx = Math.max(0, e.clientX - g.x0)
    ref.current.style.transform = `translateX(${g.dx}px)`
  }
  const soltar = () => {
    const g = gesto.current, el = ref.current
    gesto.current = null
    if (!g || !el) return
    el.classList.remove('arrastrando')
    if (g.dx > el.offsetWidth * 0.3) onVolver()
    else el.style.transform = ''
  }
  return (
    <div ref={ref} className={`pantalla-push ${saliendo ? 'saliendo' : ''}`}
      onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}>
      {children}
    </div>
  )
}

function DetalleStaff({ c, t, volver, textoVolver }: { c: Comun & { actualizar: (t: Tarea) => void }; t: Tarea; volver: (finalizada?: string) => void; textoVolver: string }) {
  const [confirmar, setConfirmar] = useState(false)
  const e = estadoDe(t, c.ahora)
  const permiso = puedeMarcar(t, c.tareas, c.usuario.id, c.ahora)
  const bloqueado = !permiso.ok || !c.conectado
  const hechos = t.pasos.filter((p) => p.hecho).length
  const faltan = t.pasos.length - hechos
  const motivo = !c.conectado ? 'Sin conexión: no se puede guardar.' : permiso.motivo
  const companeros = USUARIOS.filter((u) => t.responsables.includes(u.id) && u.id !== c.usuario.id) // R26
  const activas = tareasVisiblesAlStaff(c.tareas, c.usuario.id).filter((x) => x.id === t.id)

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
          <div className="fila"><Insignia estado={e} />{t.urgente && <Marca tipo="urgente" />}</div>
          <h1 className="titulo-detalle">{t.titulo}</h1>
          <p className="suave">{t.lugar} · {formatoHora(t.vence)}</p>
          <p className={`contador-tiempo ${esPorVencer(t, c.ahora) ? 'negrita' : 'suave'}`}><IconoCirculo tipo="porVencer" /> {textoRestante(t, c.ahora)}</p>
          {t.ejecutaPor && t.ejecutaPor !== c.usuario.id && e === 'enEjecucion' && <p className="suave">Ejecuta: {nombreDe(t.ejecutaPor)}</p>}
          {companeros.map((u) => (
            <p key={u.id} className="suave companero">
              <span className="avatar chico" aria-hidden="true">{iniciales(u.nombre)}</span>
              Con {u.nombre}: <a className="enlace-tel" href={`tel:${u.telefono}`}>{u.telefono}</a>
            </p>
          ))}
        </div>

        <div className="tarjeta entra" style={escalon(1)}>
          <div className="fila separada"><h2>Pasos</h2><span className="suave">{hechos} de {t.pasos.length} pasos</span></div>
          <div className="progreso" role="progressbar" aria-label="Avance de pasos" aria-valuemin={0} aria-valuemax={t.pasos.length} aria-valuenow={hechos}>
            <div style={{ transform: `scaleX(${t.pasos.length ? hechos / t.pasos.length : 0})` }} />
          </div>
          {bloqueado && e !== 'completada' && <p className="suave" role="status">{motivo}</p>}
          <div>
            {t.pasos.map((p, i) => (
              <label key={i} className={`paso ${bloqueado || e === 'completada' ? 'off' : ''} ${p.hecho ? 'hecho' : ''}`}>
                <input type="checkbox" checked={p.hecho} disabled={bloqueado || e === 'completada'}
                  onChange={() => c.actualizar(marcarPaso(t, i, c.usuario.id))} />
                <span className="casilla" aria-hidden="true">
                  {p.hecho && <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path className="visto" d="M2.5 7.4l3 3 6-6.4" /></svg>}
                </span>
                <span className="paso-texto">{p.texto}</span>
              </label>
            ))}
          </div>
        </div>

        {e !== 'completada' && (
          <div className="entra" style={escalon(2)}>
            <label htmlFor="obs">Observaciones (opcional)</label>
            <textarea id="obs" rows={3} value={t.observaciones} disabled={e === 'vencida'}
              onChange={(ev) => c.actualizar({ ...t, observaciones: ev.target.value })} />
          </div>
        )}
        {e !== 'completada' && (
          <div className="accion-fija">
            <button className="boton primario presionable" disabled={!puedeFinalizar(t) || bloqueado} onClick={() => setConfirmar(true)}>
              Finalizar tarea
            </button>
            {!puedeFinalizar(t) && <p className="suave centrado">Faltan {faltan} {faltan === 1 ? 'paso' : 'pasos'} para poder finalizar.</p>}
          </div>
        )}
        {e === 'completada' && t.completadaPor && <p className="suave centrado">Completada por {nombreDe(t.completadaPor)}.</p>}
      </div>
      {confirmar && (
        <Hoja titulo="¿Finalizar la tarea?" onCerrar={() => setConfirmar(false)}>
          {(cerrar) => (
            <div className="confirmacion">
              <p>Una tarea completada ya no se puede reabrir.</p>
              <button className="boton primario presionable" onClick={() => cerrar(() => {
                c.actualizar(finalizar(t, c.usuario.id))
                c.avisar('Tarea finalizada. ¡Buen trabajo!')
                setTimeout(() => volver(t.id), 700)
              })}>Sí, finalizar</button>
              <button className="boton secundario presionable" onClick={() => cerrar()}>Cancelar</button>
            </div>
          )}
        </Hoja>
      )}
    </>
  )
}

/* ---------- ADMIN ---------- */

const TITULOS: Record<Grupo, string> = {
  vencidas: 'Vencidas', porVencer: 'Próximas a vencer', enEjecucion: 'En ejecución',
  pendientes: 'Pendientes', sinAsignar: 'Sin asignar', completadas: 'Completadas',
}
const INDICADORES: { estado: Estado; grupo: Grupo }[] = [
  { estado: 'completada', grupo: 'completadas' }, { estado: 'enEjecucion', grupo: 'enEjecucion' },
  { estado: 'pendiente', grupo: 'pendientes' }, { estado: 'noAsignado', grupo: 'sinAsignar' },
  { estado: 'vencida', grupo: 'vencidas' },
]

function VistaAdmin(c: Comun & { agregar: (t: Tarea) => void }) {
  const [pestana, setPestana] = useState('tablero')
  const [crear, setCrear] = useState(false)
  const [recien, setRecien] = useState<string | null>(null)
  const franja = useFranja()
  const vencidas = c.tareas.filter((t) => estadoDe(t, c.ahora) === 'vencida').length
  return (
    <FranjaCtx.Provider value={franja.set}>
    <div className="app">
      <Franja titulo={franja.titulo} compacto={franja.fuera} nombre={c.usuario.nombre} />
      <main className="contenido">
        <AvisosSuperiores c={c} />
        <div key={pestana} className="vista">
          {pestana === 'tablero' ? <Tablero c={c} recien={recien} onCrear={() => setCrear(true)} />
            : pestana === 'equipo' ? <Equipo c={c} /> : <Perfil c={c} />}
        </div>
      </main>
      <BarraInferior
        actual={pestana}
        onElegir={(p) => { setPestana(p); window.scrollTo({ top: 0 }) }}
        onCrear={() => setCrear(true)}
        destinos={[
          { id: 'tablero', nombre: 'Tablero', icono: 'tablero', contador: vencidas, tipoContador: 'alerta', textoContador: 'vencidas' },
          { id: 'equipo', nombre: 'Equipo', icono: 'equipo' },
          { id: 'perfil', nombre: 'Perfil', icono: 'perfil' },
        ]}
      />
      {crear && (
        <Hoja titulo="Nueva tarea" onCerrar={() => setCrear(false)}>
          {(cerrar) => (
            <NuevaTarea c={c} onCreada={(t) => cerrar(() => {
              c.agregar(t); setRecien(t.id); setPestana('tablero'); c.avisar('Tarea creada.')
            })} />
          )}
        </Hoja>
      )}
    </div>
    </FranjaCtx.Provider>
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

function Tablero({ c, recien, onCrear }: { c: Comun; recien: string | null; onCrear: () => void }) {
  const grupos = gruposTablero(c.tareas, c.ahora)
  const [abiertos, setAbiertos] = useState<Record<Grupo, boolean>>({
    vencidas: true, porVencer: true, enEjecucion: true, pendientes: true, sinAsignar: true, completadas: false,
  })
  const [ref, fuera] = useFueraDeVista<HTMLHeadingElement>()
  const total = c.tareas.length
  const hechas = grupos.completadas.length
  const cuenta = (e: Estado) => c.tareas.filter((t) => estadoDe(t, c.ahora) === e).length
  const ir = (g: Grupo) => {
    setAbiertos((a) => ({ ...a, [g]: true }))
    requestAnimationFrame(() => document.getElementById(`grupo-${g}`)?.scrollIntoView({ behavior: ms('--duracion-hoja') ? 'smooth' : 'auto', block: 'start' }))
  }
  useEffect(() => {
    if (recien) requestAnimationFrame(() => document.getElementById(`tarjeta-${recien}`)?.scrollIntoView({ behavior: ms('--duracion-hoja') ? 'smooth' : 'auto', block: 'center' }))
  }, [recien])
  let n = 0
  return (
    <>
      <EncabezadoCompacto titulo="Tablero" fuera={fuera} />
      <Titulo texto="Tablero" refTitulo={ref} />
      <section className="panel entra" aria-label="Indicadores">
        <div className="indicadores">
          {INDICADORES.map(({ estado, grupo }) => <Indicador key={estado} estado={estado} n={cuenta(estado)} onIr={() => ir(grupo)} />)}
        </div>
        <p>{hechas} de {total} completadas</p>
        <div className="riel"><div style={{ transform: `scaleX(${total ? hechas / total : 0})` }} /></div>
      </section>
      {c.tareas.length === 0 && (
        <>
          <EstadoVacio texto="Todavía no hay tareas. Crea la primera con el botón de la barra." />
          <button className="boton primario presionable" onClick={onCrear}>Crear tarea</button>
        </>
      )}
      {ORDEN_GRUPOS.filter((g) => grupos[g].length > 0).map((g) => (
        <Plegable key={g} id={`grupo-${g}`} titulo={TITULOS[g]} cuenta={grupos[g].length} abierto={abiertos[g]}
          onCambiar={(a) => setAbiertos((x) => ({ ...x, [g]: a }))}>
          {grupos[g].map((t) => {
            const e = estadoDe(t, c.ahora)
            const nombres = USUARIOS.filter((u) => t.responsables.includes(u.id)).map((u) => u.nombre)
            return (
              <div key={t.id} id={`tarjeta-${t.id}`} className={`tarjeta entra ${e === 'vencida' ? 'vencida' : ''} ${t.id === recien ? 'recien' : ''}`} style={escalon(n++)}>
                <div className="fila">
                  <Insignia estado={e} />
                  {t.urgente && <Marca tipo="urgente" />}
                  {e === 'vencida' && t.responsables.length === 0 && <Marca tipo="sinResponsables" />}
                </div>
                <h2>{t.titulo}</h2>
                <p className="suave">{t.lugar} · <span className={g === 'porVencer' ? 'negrita' : ''}>{formatoHora(t.vence)}</span></p>
                <p className="suave">{nombres.length ? `Responsables: ${nombres.join(', ')}` : 'Sin responsables'}</p>
                {e === 'enEjecucion' && t.ejecutaPor && <p className="suave">Ejecuta: {nombreDe(t.ejecutaPor)}</p>}
                {e === 'enEjecucion' && (
                  <div className="progreso chico" aria-hidden="true"><div style={{ transform: `scaleX(${t.pasos.filter((p) => p.hecho).length / t.pasos.length})` }} /></div>
                )}
                {estaBloqueada(t, c.ahora) && <p className="suave">Bloqueada: está en ejecución y no se puede editar.</p>}
                {t.completadaPor && <p className="suave">Completó: {nombreDe(t.completadaPor)}</p>}
              </div>
            )
          })}
        </Plegable>
      ))}
    </>
  )
}

function Equipo({ c }: { c: Comun }) {
  const [ref, fuera] = useFueraDeVista<HTMLHeadingElement>()
  return (
    <>
      <EncabezadoCompacto titulo="Equipo" fuera={fuera} />
      <Titulo texto="Equipo" refTitulo={ref}>
        <p className="suave">Staff de ejemplo y lo que tiene a cargo ahora.</p>
      </Titulo>
      <div className="lista">
        {USUARIOS.filter((u) => u.perfil === 'staff').map((u, i) => {
          const suyas = c.tareas.filter((t) => t.responsables.includes(u.id) && estadoDe(t, c.ahora) !== 'completada')
          const ejecuta = c.tareas.find((t) => t.ejecutaPor === u.id && estadoDe(t, c.ahora) === 'enEjecucion')
          const hechas = c.tareas.filter((t) => t.completadaPor === u.id).length
          return (
            <div key={u.id} className="tarjeta entra" style={escalon(i)}>
              <div className="persona">
                <span className="avatar" aria-hidden="true">{iniciales(u.nombre)}</span>
                <div className="persona-texto">
                  <h2>{u.nombre}</h2>
                  <a className="enlace-tel" href={`tel:${u.telefono}`}>{u.telefono}</a>
                </div>
              </div>
              <p className="suave">{suyas.length} por hacer · {hechas} completadas</p>
              {ejecuta && <p className="suave">Ejecuta: «{ejecuta.titulo}»</p>}
              {suyas.map((t) => (
                <div key={t.id} className="fila mini-tarea"><Insignia estado={estadoDe(t, c.ahora)} /><span>{t.titulo}</span></div>
              ))}
            </div>
          )
        })}
      </div>
    </>
  )
}

function aLocal(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

function NuevaTarea({ c, onCreada }: { c: Comun; onCreada: (t: Tarea) => void }) {
  const [titulo, setTitulo] = useState('')
  const [lugar, setLugar] = useState(LUGARES[0])
  const [vence, setVence] = useState(aLocal(new Date(c.ahora + 3 * 3600000)))
  const [pasos, setPasos] = useState<string[]>([''])
  const [resp, setResp] = useState<string[]>([])
  const [urgente, setUrgente] = useState(false)
  const [intento, setIntento] = useState(false)
  const [guardando, setGuardando] = useState(false)

  const pasosValidos = pasos.map((p) => p.trim()).filter(Boolean)
  const errTitulo = intento && !titulo.trim() ? 'Escribe un título.' : ''
  const errPasos = intento && pasosValidos.length === 0 ? 'Agrega al menos un paso.' : ''
  const errFecha = intento && (!vence || new Date(vence).getTime() <= c.ahora) ? 'Elige una fecha y hora futuras.' : ''
  const choques = resp.map((id) => ({ id, otra: choqueDeHora(c.tareas, id, new Date(vence).toISOString(), c.ahora) })).filter((x) => x.otra)

  const guardar = () => {
    setIntento(true)
    if (!titulo.trim() || pasosValidos.length === 0 || !vence || new Date(vence).getTime() <= c.ahora) return
    setGuardando(true)
    setTimeout(() => onCreada({
      id: `t${Date.now()}`, titulo: titulo.trim(), lugar, vence: new Date(vence).toISOString(),
      pasos: pasosValidos.map((texto) => ({ texto, hecho: false })), responsables: resp, urgente,
      ejecutaPor: null, completadaPor: null, observaciones: '',
    }), 500)
  }

  return (
    <div className="formulario">
      <div className="campo">
        <label htmlFor="titulo">Título</label>
        <input id="titulo" type="text" value={titulo} aria-invalid={!!errTitulo} aria-describedby="e-titulo" onChange={(e) => setTitulo(e.target.value)} />
        {errTitulo && <p id="e-titulo" className="error-campo">{errTitulo}</p>}
      </div>
      <div className="campo">
        <label htmlFor="lugar">Lugar</label>
        <select id="lugar" value={lugar} onChange={(e) => setLugar(e.target.value)}>
          {LUGARES.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>
      <div className="campo">
        <label htmlFor="vence">Vence</label>
        <input id="vence" type="datetime-local" value={vence} aria-invalid={!!errFecha} aria-describedby="e-fecha" onChange={(e) => setVence(e.target.value)} />
        {errFecha && <p id="e-fecha" className="error-campo">{errFecha}</p>}
      </div>
      <div>
        <span className="etiqueta">Pasos del checklist</span>
        {pasos.map((p, i) => (
          <div key={i} className="paso-nuevo entra">
            <span className="numero" aria-hidden="true">{i + 1}</span>
            <input type="text" aria-label={`Paso ${i + 1}`} value={p} aria-describedby={errPasos ? 'e-pasos' : undefined}
              onChange={(e) => setPasos(pasos.map((x, j) => (j === i ? e.target.value : x)))} />
          </div>
        ))}
        {errPasos && <p id="e-pasos" className="error-campo">{errPasos}</p>}
        <button className="boton secundario presionable" onClick={() => setPasos([...pasos, ''])}>Agregar paso</button>
      </div>
      <fieldset className="grupo-campos">
        <legend className="etiqueta">Responsables (opcional)</legend>
        <div className="resumen envuelve">
          {USUARIOS.filter((u) => u.perfil === 'staff').map((u) => (
            <label key={u.id} className="chip seleccionable presionable">
              <input type="checkbox" checked={resp.includes(u.id)}
                onChange={() => setResp(resp.includes(u.id) ? resp.filter((x) => x !== u.id) : [...resp, u.id])} />
              <span className="avatar chico" aria-hidden="true">{iniciales(u.nombre)}</span>
              {u.nombre}
            </label>
          ))}
        </div>
        {choques.map(({ id, otra }) => (
          <Aviso key={id} tipo="atencion" icono="atencion">
            {nombreDe(id)} ya tiene otra tarea que vence a las {new Date(otra!.vence).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}.
          </Aviso>
        ))}
      </fieldset>
      <label className="opcion">
        <input type="checkbox" checked={urgente} onChange={(e) => setUrgente(e.target.checked)} />
        Urgente (abierta a todo el staff)
      </label>
      <button className="boton primario presionable" onClick={guardar} disabled={!c.conectado || guardando}>
        {guardando ? <><IconoCirculo tipo="cargando" /> Guardando…</> : 'Guardar tarea'}
      </button>
      {!c.conectado && <p className="suave">Sin conexión: no se puede guardar.</p>}
    </div>
  )
}
