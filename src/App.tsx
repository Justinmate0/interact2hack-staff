import { useEffect, useState } from 'react'
import {
  choqueDeHora, estaBloqueada, estadoDe, esPorVencer, finalizar, gruposTablero, marcarPaso,
  ORDEN_GRUPOS, puedeFinalizar, puedeMarcar, tareasVisiblesAlStaff, textoRestante,
  LUGARES, type Estado, type Grupo, type Tarea, type Usuario,
} from './dominio/tareas'
import { tareasIniciales, USUARIOS } from './datos/semilla'
import { Aviso, Insignia, Marca, TarjetaTarea, Ventana, formatoHora, nombreEstado } from './componentes/Basicos'
import { IconoCirculo } from './componentes/iconos'

const CLAVE = 'i2h-prototipo-tareas'
type Tema = 'auto' | 'claro' | 'oscuro'

function leerTareas(): Tarea[] {
  try {
    const g = localStorage.getItem(CLAVE)
    if (g) return JSON.parse(g) as Tarea[]
  } catch { /* sin almacenamiento: se usan los datos de ejemplo */ }
  return tareasIniciales(Date.now())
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

export function App() {
  const [tareas, setTareas] = useState<Tarea[]>(leerTareas)
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [tema, setTema] = useState<Tema>(() => (localStorage.getItem('i2h-tema') as Tema) || 'auto')
  const ahora = useAhora()
  const conectado = useConexion()
  const [cargando, setCargando] = useState(true)
  useEffect(() => { const id = setTimeout(() => setCargando(false), 350); return () => clearTimeout(id) }, [])

  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(tareas)) } catch { /* ignorar */ } }, [tareas])
  useEffect(() => {
    if (tema === 'auto') document.documentElement.removeAttribute('data-tema')
    else document.documentElement.setAttribute('data-tema', tema)
    try { localStorage.setItem('i2h-tema', tema) } catch { /* ignorar */ }
  }, [tema])

  const actualizar = (t: Tarea) => setTareas((ts) => ts.map((x) => (x.id === t.id ? t : x)))
  const reiniciar = () => setTareas(tareasIniciales(Date.now()))

  if (cargando) return <Cargando />
  if (!usuario) return <Entrada onEntrar={setUsuario} />
  const comun = { tareas, ahora, conectado, usuario, tema, setTema, salir: () => setUsuario(null), reiniciar }
  return usuario.perfil === 'staff'
    ? <VistaStaff {...comun} actualizar={actualizar} />
    : <VistaAdmin {...comun} agregar={(t) => setTareas((ts) => [...ts, t])} />
}

interface Comun {
  tareas: Tarea[]; ahora: number; conectado: boolean; usuario: Usuario
  tema: Tema; setTema: (t: Tema) => void; salir: () => void; reiniciar: () => void
}

function Cargando() {
  return (
    <div className="app" aria-busy="true">
      <Franja detalle="Cargando" />
      <main className="contenido">
        <div className="esqueleto" /><div className="esqueleto" /><div className="esqueleto" />
      </main>
    </div>
  )
}

function Franja({ detalle }: { detalle: string }) {
  return (
    <header className="franja">
      <span className="logo">Interact<b>2</b>Hack</span>
      <small>{detalle}</small>
    </header>
  )
}

function Entrada({ onEntrar }: { onEntrar: (u: Usuario) => void }) {
  return (
    <div className="app">
      <Franja detalle="Prototipo" />
      <main className="contenido">
        <h1>Entrar</h1>
        <p className="suave">Prototipo con datos de ejemplo. El inicio de sesión real se conecta después; aquí eliges con qué perfil probar.</p>
        <h2>Staff (celular)</h2>
        {USUARIOS.filter((u) => u.perfil === 'staff').map((u) => (
          <button key={u.id} className="boton secundario" onClick={() => onEntrar(u)}>Entrar como {u.nombre}</button>
        ))}
        <h2>Administrador</h2>
        <button className="boton primario" onClick={() => onEntrar(USUARIOS[0])}>Entrar como administrador</button>
      </main>
    </div>
  )
}

function Perfil({ c }: { c: Comun }) {
  return (
    <>
      <h1>Perfil</h1>
      <div className="tarjeta">
        <h2>{c.usuario.nombre}</h2>
        <p className="suave">{c.usuario.perfil === 'admin' ? 'Administrador' : 'Staff'} · {c.usuario.telefono}</p>
      </div>
      <div className="tarjeta" role="radiogroup" aria-label="Tema">
        <h2>Tema</h2>
        {(['auto', 'claro', 'oscuro'] as Tema[]).map((t) => (
          <label key={t} className="opcion">
            <input type="radio" name="tema" checked={c.tema === t} onChange={() => c.setTema(t)} />
            {t === 'auto' ? 'Automático' : t === 'claro' ? 'Claro' : 'Oscuro'}
          </label>
        ))}
      </div>
      <button className="boton secundario" onClick={c.reiniciar}>Reiniciar datos de ejemplo</button>
      <button className="boton peligro" onClick={c.salir}>Cerrar sesión</button>
    </>
  )
}

function Barra({ items, actual, onElegir }: { items: string[]; actual: string; onElegir: (s: string) => void }) {
  return (
    <div className="barra-inferior">
      <nav aria-label="Principal">
        {items.map((i) => (
          <button key={i} aria-current={actual === i ? 'page' : undefined} onClick={() => onElegir(i)}>{i}</button>
        ))}
      </nav>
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

/* ---------- STAFF ---------- */

function VistaStaff(c: Comun & { actualizar: (t: Tarea) => void }) {
  const [pestana, setPestana] = useState('Mis tareas')
  const [abierta, setAbierta] = useState<string | null>(null)
  const mias = tareasVisiblesAlStaff(c.tareas, c.usuario.id)
  const activas = mias.filter((t) => estadoDe(t, c.ahora) !== 'completada')
  const historial = c.tareas.filter((t) => t.completadaPor === c.usuario.id) // R25

  const tarea = c.tareas.find((t) => t.id === abierta)
  return (
    <div className="app">
      <Franja detalle={c.usuario.nombre} />
      <main className="contenido">
        <AvisosSuperiores c={c} tareasStaff={activas} />
        {tarea ? (
          <DetalleStaff c={c} t={tarea} volver={() => setAbierta(null)} />
        ) : pestana === 'Mis tareas' ? (
          <>
            <h1>Mis tareas</h1>
            {activas.length === 0 && <p className="vacio">No tienes tareas asignadas por ahora.</p>}
            {activas.map((t) => (
              <TarjetaTarea key={t.id} t={t} ahora={c.ahora} onAbrir={() => setAbierta(t.id)}
                extra={<p className="suave"><span className={esPorVencer(t, c.ahora) ? 'negrita' : ''}>{textoRestante(t, c.ahora)}</span>
                  {t.ejecutaPor && t.ejecutaPor !== c.usuario.id && ` · Ejecuta: ${USUARIOS.find((u) => u.id === t.ejecutaPor)?.nombre}`}</p>} />
            ))}
          </>
        ) : pestana === 'Historial' ? (
          <>
            <h1>Historial</h1>
            {historial.length === 0 && <p className="vacio">Todavía no has completado tareas.</p>}
            {historial.map((t) => <TarjetaTarea key={t.id} t={t} ahora={c.ahora} onAbrir={() => setAbierta(t.id)} />)}
          </>
        ) : <Perfil c={c} />}
      </main>
      <Barra items={['Mis tareas', 'Historial', 'Perfil']} actual={pestana} onElegir={(p) => { setAbierta(null); setPestana(p) }} />
    </div>
  )
}

function DetalleStaff({ c, t, volver }: { c: Comun & { actualizar: (t: Tarea) => void }; t: Tarea; volver: () => void }) {
  const [confirmar, setConfirmar] = useState(false)
  const [exito, setExito] = useState(false)
  const e = estadoDe(t, c.ahora)
  const permiso = puedeMarcar(t, c.tareas, c.usuario.id, c.ahora)
  const bloqueado = !permiso.ok || !c.conectado
  const hechos = t.pasos.filter((p) => p.hecho).length
  const motivo = !c.conectado ? 'Sin conexión: no se puede guardar.' : permiso.motivo
  const companeros = USUARIOS.filter((u) => t.responsables.includes(u.id) && u.id !== c.usuario.id) // R26

  return (
    <>
      <button className="boton secundario" onClick={volver}>Volver</button>
      {exito && <Aviso tipo="exito" icono="exito">Tarea finalizada. ¡Buen trabajo!</Aviso>}
      <div className="tarjeta">
        <div className="fila"><Insignia estado={e} />{t.urgente && <Marca tipo="urgente" />}</div>
        <h1 className="titulo-detalle">{t.titulo}</h1>
        <p className="suave">{t.lugar} · {formatoHora(t.vence)}</p>
        <p className={esPorVencer(t, c.ahora) ? 'negrita' : 'suave'}>{textoRestante(t, c.ahora)}</p>
        {t.ejecutaPor && t.ejecutaPor !== c.usuario.id && e === 'enEjecucion' &&
          <p className="suave">Ejecuta: {USUARIOS.find((u) => u.id === t.ejecutaPor)?.nombre}</p>}
        {companeros.map((u) => (
          <p key={u.id} className="suave">Con {u.nombre}: <a className="enlace-tel" href={`tel:${u.telefono}`}>{u.telefono}</a></p>
        ))}
      </div>

      <div className="tarjeta">
        <h2>Pasos</h2>
        {bloqueado && e !== 'completada' && <p className="suave" role="status">{motivo}</p>}
        <div>
          {t.pasos.map((p, i) => (
            <label key={i} className={`paso ${bloqueado || e === 'completada' ? 'off' : ''}`}>
              <input type="checkbox" checked={p.hecho} disabled={bloqueado || e === 'completada'}
                onChange={() => c.actualizar(marcarPaso(t, i, c.usuario.id))} />
              <span className="casilla" aria-hidden="true">
                {p.hecho && <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2.5 7.4l3 3 6-6.4" /></svg>}
              </span>
              {p.texto}
            </label>
          ))}
        </div>
        <p className="suave">{hechos} de {t.pasos.length} pasos</p>
        <div className="progreso" role="progressbar" aria-valuemin={0} aria-valuemax={t.pasos.length} aria-valuenow={hechos}>
          <div style={{ width: `${(hechos / t.pasos.length) * 100}%` }} />
        </div>
      </div>

      {e !== 'completada' && (
        <>
          <div>
            <label htmlFor="obs">Observaciones (opcional)</label>
            <textarea id="obs" rows={3} value={t.observaciones} disabled={e === 'vencida'}
              onChange={(ev) => c.actualizar({ ...t, observaciones: ev.target.value })} />
          </div>
          <button className="boton primario" disabled={!puedeFinalizar(t) || bloqueado} onClick={() => setConfirmar(true)}>Finalizar tarea</button>
          {!puedeFinalizar(t) && <p className="suave">Faltan {t.pasos.length - hechos} {t.pasos.length - hechos === 1 ? 'paso' : 'pasos'} para poder finalizar.</p>}
        </>
      )}
      {confirmar && (
        <Ventana titulo="¿Finalizar la tarea?" texto="Una tarea completada ya no se puede reabrir."
          si="Sí, finalizar" no="Cancelar" onNo={() => setConfirmar(false)}
          onSi={() => { c.actualizar(finalizar(t, c.usuario.id)); setConfirmar(false); setExito(true) }} />
      )}
    </>
  )
}

/* ---------- ADMIN ---------- */

const TITULOS: Record<Grupo, string> = {
  vencidas: 'Vencidas', porVencer: 'Próximas a vencer', enEjecucion: 'En ejecución',
  pendientes: 'Pendientes', sinAsignar: 'Sin asignar', completadas: 'Completadas',
}
const INDICADORES: Estado[] = ['completada', 'enEjecucion', 'pendiente', 'noAsignado', 'vencida']

function VistaAdmin(c: Comun & { agregar: (t: Tarea) => void }) {
  const [pestana, setPestana] = useState('Tablero')
  const [aviso, setAviso] = useState('')
  return (
    <div className="app">
      <Franja detalle={c.usuario.nombre} />
      <main className="contenido">
        {!c.conectado && <AvisosSuperiores c={c} />}
        {aviso && <Aviso tipo="exito" icono="exito">{aviso}</Aviso>}
        {pestana === 'Tablero' ? <Tablero c={c} /> : pestana === 'Nueva tarea'
          ? <NuevaTarea c={c} onCreada={() => { setAviso('Tarea creada.'); setPestana('Tablero') }} />
          : <Perfil c={c} />}
      </main>
      <Barra items={['Tablero', 'Nueva tarea', 'Perfil']} actual={pestana} onElegir={(p) => { setAviso(''); setPestana(p) }} />
    </div>
  )
}

function Tablero({ c }: { c: Comun }) {
  const grupos = gruposTablero(c.tareas, c.ahora)
  const total = c.tareas.length
  const hechas = grupos.completadas.length
  const cuenta = (e: Estado) => c.tareas.filter((t) => estadoDe(t, c.ahora) === e).length
  return (
    <>
      <h1>Tablero</h1>
      <section className="panel" aria-label="Indicadores">
        <div className="indicadores">
          {INDICADORES.map((e) => {
            const n = cuenta(e)
            return (
              <div key={e} className={`indicador ${n === 0 ? 'cero' : ''} ${e === 'vencida' && n > 0 ? 'alerta' : ''}`}>
                <span className="cifra">{n}</span>
                <span className="nombre"><IconoCirculo tipo={e} />{nombreEstado(e)}</span>
              </div>
            )
          })}
        </div>
        <p>{hechas} de {total} completadas</p>
        <div className="riel"><div style={{ width: total ? `${(hechas / total) * 100}%` : 0 }} /></div>
      </section>
      {c.tareas.length === 0 && <p className="vacio">Todavía no hay tareas. Crea la primera en «Nueva tarea».</p>}
      {ORDEN_GRUPOS.filter((g) => grupos[g].length > 0).map((g) => {
        const lista = (
          <>
            {grupos[g].map((t) => {
              const nombres = USUARIOS.filter((u) => t.responsables.includes(u.id)).map((u) => u.nombre)
              const ejecuta = USUARIOS.find((u) => u.id === t.ejecutaPor)
              return (
                <div key={t.id} className={`tarjeta ${estadoDe(t, c.ahora) === 'vencida' ? 'vencida' : ''}`}>
                  <div className="fila">
                    <Insignia estado={estadoDe(t, c.ahora)} />
                    {t.urgente && <Marca tipo="urgente" />}
                    {estadoDe(t, c.ahora) === 'vencida' && t.responsables.length === 0 && <Marca tipo="sinResponsables" />}
                  </div>
                  <h2>{t.titulo}</h2>
                  <p className="suave">{t.lugar} · <span className={g === 'porVencer' ? 'negrita' : ''}>{formatoHora(t.vence)}</span></p>
                  <p className="suave">{nombres.length ? `Responsables: ${nombres.join(', ')}` : 'Sin responsables'}</p>
                  {estadoDe(t, c.ahora) === 'enEjecucion' && ejecuta && <p className="suave">Ejecuta: {ejecuta.nombre}</p>}
                  {estaBloqueada(t, c.ahora) && <p className="suave">Bloqueada: está en ejecución y no se puede editar.</p>}
                  {t.completadaPor && <p className="suave">Completó: {USUARIOS.find((u) => u.id === t.completadaPor)?.nombre}</p>}
                </div>
              )
            })}
          </>
        )
        return g === 'completadas' ? (
          <details key={g} className="grupo"><summary>{TITULOS[g]} <span className="cuenta">{grupos[g].length}</span></summary>{lista}</details>
        ) : (
          <section key={g} className="grupo" aria-label={TITULOS[g]}>
            <h2 className="grupo-titulo">{TITULOS[g]} <span className="cuenta">{grupos[g].length}</span></h2>
            {lista}
          </section>
        )
      })}
    </>
  )
}

function aLocal(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

function NuevaTarea({ c, onCreada }: { c: Comun & { agregar: (t: Tarea) => void }; onCreada: () => void }) {
  const [titulo, setTitulo] = useState('')
  const [lugar, setLugar] = useState(LUGARES[0])
  const [vence, setVence] = useState(aLocal(new Date(c.ahora + 3 * 3600000)))
  const [pasos, setPasos] = useState<string[]>([''])
  const [resp, setResp] = useState<string[]>([])
  const [urgente, setUrgente] = useState(false)
  const [intento, setIntento] = useState(false)

  const pasosValidos = pasos.map((p) => p.trim()).filter(Boolean)
  const errTitulo = intento && !titulo.trim() ? 'Escribe un título.' : ''
  const errPasos = intento && pasosValidos.length === 0 ? 'Agrega al menos un paso.' : ''
  const errFecha = intento && (!vence || new Date(vence).getTime() <= c.ahora) ? 'Elige una fecha y hora futuras.' : ''
  const choques = resp.map((id) => ({ id, otra: choqueDeHora(c.tareas, id, new Date(vence).toISOString(), c.ahora) })).filter((x) => x.otra)

  const guardar = () => {
    setIntento(true)
    if (!titulo.trim() || pasosValidos.length === 0 || !vence || new Date(vence).getTime() <= c.ahora) return
    c.agregar({
      id: `t${Date.now()}`, titulo: titulo.trim(), lugar, vence: new Date(vence).toISOString(),
      pasos: pasosValidos.map((texto) => ({ texto, hecho: false })), responsables: resp, urgente,
      ejecutaPor: null, completadaPor: null, observaciones: '',
    })
    onCreada()
  }

  return (
    <>
      <h1>Nueva tarea</h1>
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
          <input key={i} type="text" className="separado" aria-label={`Paso ${i + 1}`} value={p}
            onChange={(e) => setPasos(pasos.map((x, j) => (j === i ? e.target.value : x)))} />
        ))}
        {errPasos && <p className="error-campo">{errPasos}</p>}
        <button className="boton secundario" onClick={() => setPasos([...pasos, ''])}>Agregar paso</button>
      </div>
      <fieldset className="grupo-campos">
        <legend className="etiqueta">Responsables (opcional)</legend>
        {USUARIOS.filter((u) => u.perfil === 'staff').map((u) => (
          <label key={u.id} className="opcion">
            <input type="checkbox" checked={resp.includes(u.id)}
              onChange={() => setResp(resp.includes(u.id) ? resp.filter((x) => x !== u.id) : [...resp, u.id])} />
            {u.nombre}
          </label>
        ))}
        {choques.map(({ id, otra }) => (
          <Aviso key={id} tipo="atencion" icono="atencion">
            {USUARIOS.find((u) => u.id === id)?.nombre} ya tiene otra tarea que vence a las {new Date(otra!.vence).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}.
          </Aviso>
        ))}
      </fieldset>
      <label className="opcion">
        <input type="checkbox" checked={urgente} onChange={(e) => setUrgente(e.target.checked)} />
        Urgente (abierta a todo el staff)
      </label>
      <button className="boton primario" onClick={guardar} disabled={!c.conectado}>Guardar tarea</button>
      {!c.conectado && <p className="suave">Sin conexión: no se puede guardar.</p>}
    </>
  )
}

