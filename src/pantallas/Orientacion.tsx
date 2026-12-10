import { useState, type ReactNode } from 'react'
import { AnimatePresence, m } from 'motion/react'
import type { ItemAtencion, SiguienteAccion, TipoAtencion } from '../dominio/guia'
import type { Estado } from '../dominio/tareas'
import { Insignia, Marca } from '../componentes/Basicos'
import { Hoja } from '../componentes/Hoja'
import { IconoCirculo, type Icono } from '../componentes/iconos'
import { curva, ms, px } from '../componentes/movimiento'
import { guiaVista, marcarGuiaVista } from '../datos/preferencias'

type Perfil = 'admin' | 'staff'
const entrada = () => ({
  initial: { opacity: 0, y: px('--subida') },
  animate: { opacity: 1, y: 0 },
  transition: { duration: ms('--duracion-hoja') / 1000, ease: curva() },
})

// Anillo de avance de pasos (H-36.b): el arco lima crece con cada paso marcado.
function Anillo({ hechos, total, icono }: { hechos: number; total: number; icono?: Icono }) {
  const frac = total ? hechos / total : 0
  return (
    <span className="anillo" aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <circle className="anillo-riel" cx="24" cy="24" r="21" pathLength={1} />
        {total > 0 && <circle className="anillo-avance" cx="24" cy="24" r="21" pathLength={1} strokeDasharray={`${frac} 1`} />}
      </svg>
      <span className="anillo-centro">{icono ? <IconoCirculo tipo={icono} /> : `${hechos}/${total}`}</span>
    </span>
  )
}

const ICONO_ACCION: Record<SiguienteAccion['tipo'], Icono | undefined> = {
  continuar: undefined, finalizar: 'completada', terminar: undefined, empezar: undefined, esperar: 'atencion', alDia: 'exito',
}

// H-36: lo único que le toca ahora a la persona del staff, con un solo botón.
export function TarjetaAhora({ s, onAbrir }: { s: SiguienteAccion; onAbrir: (id: string) => void }) {
  const icono = ICONO_ACCION[s.tipo] ?? (s.tipo === 'empezar' ? 'pendiente' : undefined)
  const conAnillo = s.tipo === 'continuar' || s.tipo === 'terminar' || s.tipo === 'finalizar'
  return (
    <m.section key={`${s.tipo}-${s.tarea?.id ?? ''}`} className={`ahora ahora-${s.tipo}`} aria-labelledby="ahora-titulo" {...entrada()}>
      <span className="ahora-etiqueta">
        {s.tipo === 'continuar' || s.tipo === 'terminar' ? <IconoCirculo tipo="enEjecucion" /> : <IconoCirculo tipo={icono ?? 'pendiente'} />}
        {s.tipo === 'alDia' ? 'Todo listo' : s.tipo === 'esperar' ? 'En espera' : 'Ahora'}
      </span>
      <div className="ahora-cuerpo">
        <Anillo hechos={s.hechos} total={conAnillo ? s.total : 0} icono={conAnillo ? undefined : icono} />
        <div className="ahora-texto">
          <h2 id="ahora-titulo">{s.titulo}</h2>
          <p>{s.detalle}</p>
        </div>
      </div>
      {s.boton && s.tarea && (
        <button className="boton lima presionable" onClick={() => s.tarea && onAbrir(s.tarea.id)}>
          {s.boton}
        </button>
      )}
    </m.section>
  )
}

const ICONO_ATENCION: Record<TipoAtencion, Icono> = { vencida: 'vencida', sinResponsables: 'sinResponsables', sinEmpezar: 'porVencer', atrasada: 'atrasada' }
const VISIBLES = 3

// H-39: lo que necesita una decisión del administrador.
export function Atencion({ items, onAbrir }: { items: ItemAtencion[]; onAbrir: (id: string) => void }) {
  const [todas, setTodas] = useState(false)
  const lista = todas ? items : items.slice(0, VISIBLES)
  if (items.length === 0) {
    return (
      <m.section className="atencion en-orden" aria-labelledby="atencion-titulo" {...entrada()}>
        <h2 id="atencion-titulo"><IconoCirculo tipo="exito" /> Todo en orden</h2>
        <p className="suave">Nada vencido, todo tiene responsables y lo que vence pronto ya empezó.</p>
      </m.section>
    )
  }
  return (
    <m.section className="atencion" aria-labelledby="atencion-titulo" {...entrada()}>
      <div className="fila separada">
        <h2 id="atencion-titulo"><IconoCirculo tipo="atencion" /> Necesita tu atención</h2>
        <span className="cuenta-atencion" aria-label={`${items.length} tareas`}>{items.length}</span>
      </div>
      <ul className="atencion-lista">
        <AnimatePresence initial={false}>
          {lista.map((i) => (
            <m.li key={i.tarea.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              transition={{ duration: ms('--duracion-media') / 1000, ease: curva() }}>
              <button className={`atencion-item presionable a-${i.tipo}`} onClick={() => onAbrir(i.tarea.id)}>
                <IconoCirculo tipo={ICONO_ATENCION[i.tipo]} />
                <span className="atencion-texto">
                  <strong>{i.tarea.titulo}</strong>
                  <span>{i.motivo}. {i.accion}</span>
                </span>
                <IconoCirculo tipo="plegar" clase="flecha-ir" />
              </button>
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
      {items.length > VISIBLES && (
        <button className="boton-texto presionable" aria-expanded={todas} onClick={() => setTodas(!todas)}>
          {todas ? 'Ver menos' : `Ver las ${items.length}`}
        </button>
      )}
    </m.section>
  )
}

// H-38.b: el aviso resumido de tareas por vencer, tocable para filtrar.
export function AvisoPorVencer({ texto, onVer }: { texto: string; onVer?: () => void }) {
  if (!onVer) {
    return <div className="aviso por-vencer" role="status"><IconoCirculo tipo="porVencer" /><div>{texto}</div></div>
  }
  return (
    <button className="aviso por-vencer aviso-boton presionable" onClick={onVer}>
      <IconoCirculo tipo="porVencer" />
      <span>{texto}</span>
      <span className="aviso-ver">Ver</span>
    </button>
  )
}

// H-40.c: qué significa cada estado y qué hacer en él, según el perfil.
type Fila = { estado?: Estado; marca?: 'porVencer' | 'atrasada' | 'urgente' | 'sinResponsables'; texto: string }
const LEYENDA: Record<Perfil, Fila[]> = {
  staff: [
    { estado: 'pendiente', texto: 'Te toca. Marca el primer paso para empezarla.' },
    { estado: 'enEjecucion', texto: 'Ya se empezó. Solo puedes tener una a la vez: termínala antes de empezar otra.' },
    { marca: 'porVencer', texto: 'Falta menos de 1 hora. Te avisamos arriba.' },
    { estado: 'vencida', texto: 'Pasó la hora sin empezarse. Un administrador debe cambiarle la fecha.' },
    { marca: 'atrasada', texto: 'Venció, pero como la empezaste aún la puedes terminar.' },
    { estado: 'completada', texto: 'Terminada. La encuentras en Historial.' },
    { marca: 'urgente', texto: 'Cualquiera del staff la puede tomar.' },
  ],
  admin: [
    { estado: 'noAsignado', texto: 'Nadie la tiene. Asígnala a alguien del staff.' },
    { estado: 'pendiente', texto: 'Asignada, pero nadie la empezó.' },
    { estado: 'enEjecucion', texto: 'Alguien ya marcó un paso. No se puede editar mientras tanto.' },
    { marca: 'porVencer', texto: 'Falta menos de 1 hora. Si nadie la empezó, sale en «Necesita tu atención».' },
    { estado: 'vencida', texto: 'Pasó la hora sin terminarse. Cámbiale la fecha o reasígnala.' },
    { marca: 'atrasada', texto: 'Venció, pero quien la empezó la puede terminar.' },
    { estado: 'completada', texto: 'Terminada. Puedes reabrirla si algo quedó mal.' },
    { marca: 'urgente', texto: 'La ve todo el staff y la puede tomar cualquiera.' },
  ],
}

function Leyenda({ perfil, onGuia }: { perfil: Perfil; onGuia: () => void }) {
  return (
    <div className="leyenda">
      <ul>
        {LEYENDA[perfil].map((f) => (
          <li key={f.estado ?? f.marca}>
            {f.estado ? <Insignia estado={f.estado} /> : f.marca && <Marca tipo={f.marca} />}
            <p>{f.texto}</p>
          </li>
        ))}
      </ul>
      <button className="boton secundario presionable" onClick={onGuia}>Ver la guía otra vez</button>
    </div>
  )
}

// H-40.a: guía de tres pasos por perfil.
const PASOS_GUIA: Record<Perfil, { titulo: string; texto: string; icono: Icono }[]> = {
  staff: [
    { icono: 'misTareas', titulo: 'Arriba ves lo que te toca', texto: 'La tarjeta «Ahora» te dice qué tarea hacer y cuántos pasos te faltan. Tócala para abrirla.' },
    { icono: 'enEjecucion', titulo: 'Marca los pasos en orden', texto: 'El primer paso que marcas pone la tarea en ejecución. El que sigue lleva la marca «Sigue».' },
    { icono: 'completada', titulo: 'Finaliza cuando esté todo', texto: 'Con todos los pasos marcados, toca «Finalizar tarea». Si algo vence en menos de 1 hora, te avisamos arriba.' },
  ],
  admin: [
    { icono: 'atencion', titulo: 'Arriba, lo que te necesita', texto: '«Necesita tu atención» junta las vencidas, las que no tienen responsables y las que nadie empezó, y te dice qué hacer.' },
    { icono: 'crear', titulo: 'Crea tareas con el botón +', texto: 'Ponle lugar, hora, pasos y responsables. Si alguien ya tiene algo a esa hora, te avisamos.' },
    { icono: 'tablero', titulo: 'Sigue el avance en vivo', texto: 'El tablero y el mapa se actualizan solos cuando el staff marca pasos.' },
  ],
}

function Guia({ perfil, onListo }: { perfil: Perfil; onListo: () => void }) {
  const [i, setI] = useState(0)
  const pasos = PASOS_GUIA[perfil]
  const p = pasos[i]
  const ultimo = i === pasos.length - 1
  return (
    <div className="guia">
      <div className="guia-escena" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <m.div key={i} className="guia-paso" initial={{ opacity: 0, x: px('--espacio-6') }} animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -px('--espacio-6') }} transition={{ duration: ms('--duracion-media') / 1000, ease: curva() }}>
            <span className="guia-icono" aria-hidden="true"><IconoCirculo tipo={p.icono} /></span>
            <p className="solo-lector">Paso {i + 1} de {pasos.length}</p>
            <h3>{p.titulo}</h3>
            <p>{p.texto}</p>
          </m.div>
        </AnimatePresence>
      </div>
      <div className="guia-puntos" aria-hidden="true">
        {pasos.map((_, k) => <span key={k} className={k === i ? 'activo' : ''} />)}
      </div>
      <button className="boton primario presionable" onClick={() => (ultimo ? onListo() : setI(i + 1))}>{ultimo ? 'Entendido' : 'Siguiente'}</button>
      {!ultimo && <button className="boton secundario presionable" onClick={onListo}>Saltar</button>}
    </div>
  )
}

// Ayuda de cada perfil: la guía sale sola la primera vez (H-40.a) y se reabre desde Perfil o «Ayuda».
export function useAyuda(perfil: Perfil) {
  const [abierta, setAbierta] = useState<'guia' | 'estados' | null>(() => (guiaVista(perfil) ? null : 'guia'))
  const cerrarGuia = () => { marcarGuiaVista(perfil); setAbierta(null) }
  const hojas: ReactNode = abierta === 'guia' ? (
    <Hoja key="guia" titulo={perfil === 'staff' ? 'Así funciona tu app' : 'Así funciona el tablero'} onCerrar={cerrarGuia}>
      {(cerrar) => <Guia perfil={perfil} onListo={() => cerrar()} />}
    </Hoja>
  ) : abierta === 'estados' ? (
    <Hoja key="estados" titulo="¿Qué significa cada estado?" onCerrar={() => setAbierta(null)}>
      {(cerrar) => <Leyenda perfil={perfil} onGuia={() => cerrar(() => setAbierta('guia'))} />}
    </Hoja>
  ) : null
  return { verGuia: () => setAbierta('guia'), verEstados: () => setAbierta('estados'), hojas }
}

// Botón «Ayuda» que va junto al título (H-40.c).
export function BotonAyuda({ onClick }: { onClick: () => void }) {
  return (
    <button className="boton-ayuda presionable" onClick={onClick}>
      <IconoCirculo tipo="ayuda" /> Ayuda
    </button>
  )
}
