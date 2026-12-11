import { useCallback, useId, useState, type ReactNode } from 'react'
import { AnimatePresence, m } from 'motion/react'
import type { ItemAtencion, SiguienteAccion, TipoAtencion } from '../dominio/guia'
import type { Estado } from '../dominio/tareas'
import { Insignia, Marca } from '../componentes/Basicos'
import { Hoja } from '../componentes/Hoja'
import { Recorrido, type PasoRecorrido } from '../componentes/Recorrido'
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
  const id = useId()
  return (
    <m.section key={`${s.tipo}-${s.tarea?.id ?? ''}`} className={`ahora ahora-${s.tipo}`} aria-labelledby={id} data-recorrido="ahora" {...entrada()}>
      <span className="ahora-etiqueta">
        {s.tipo === 'continuar' || s.tipo === 'terminar' ? <IconoCirculo tipo="enEjecucion" /> : <IconoCirculo tipo={icono ?? 'pendiente'} />}
        {s.tipo === 'alDia' ? 'Todo listo' : s.tipo === 'esperar' ? 'En espera' : 'Ahora'}
      </span>
      <div className="ahora-cuerpo">
        <Anillo hechos={s.hechos} total={conAnillo ? s.total : 0} icono={conAnillo ? undefined : icono} />
        <div className="ahora-texto">
          <h2 id={id}>{s.titulo}</h2>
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

const ICONO_ATENCION: Record<TipoAtencion, Icono> = { problema: 'problema', vencida: 'vencida', sinResponsables: 'sinResponsables', sinEmpezar: 'porVencer', atrasada: 'atrasada' }
const VISIBLES = 3

// H-39: lo que necesita una decisión del administrador.
export function Atencion({ items, onAbrir }: { items: ItemAtencion[]; onAbrir: (id: string) => void }) {
  const [todas, setTodas] = useState(false)
  const id = useId()
  const lista = todas ? items : items.slice(0, VISIBLES)
  if (items.length === 0) {
    return (
      <m.section className="atencion en-orden" aria-labelledby={id} data-recorrido="atencion" {...entrada()}>
        <h2 id={id}><IconoCirculo tipo="exito" /> Todo en orden</h2>
        <p className="suave">Nada vencido ni sin asignar, y lo que vence en menos de 1 hora ya se empezó.</p>
      </m.section>
    )
  }
  const distintas = new Set(items.map((i) => i.tarea.id)).size // una tarea con dos motivos cuenta una vez
  return (
    <m.section className="atencion" aria-labelledby={id} data-recorrido="atencion" {...entrada()}>
      <div className="fila separada">
        <h2 id={id}><IconoCirculo tipo="atencion" /> Necesita tu atención</h2>
        <span className="cuenta-atencion"><span aria-hidden="true">{distintas}</span><span className="solo-lector">{distintas === 1 ? '1 tarea' : `${distintas} tareas`}</span></span>
      </div>
      <ul className="atencion-lista">
        <AnimatePresence initial={false}>
          {lista.map((i) => (
            <m.li key={`${i.tarea.id}-${i.tipo}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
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

// H-40.c: qué significa cada estado y qué hacer en él, según el perfil.
type Fila = { estado?: Estado; marca?: 'porVencer' | 'atrasada' | 'urgente' | 'sinResponsables'; texto: string }
const LEYENDA: Record<Perfil, Fila[]> = {
  staff: [
    { estado: 'pendiente', texto: 'Te toca. Marca el primer paso para empezarla.' },
    { estado: 'enEjecucion', texto: 'Ya se empezó. Solo puedes tener una a la vez: termínala antes de empezar otra.' },
    { marca: 'porVencer', texto: 'Falta menos de 1 hora. Te avisamos arriba.' },
    { estado: 'vencida', texto: 'Pasó la hora sin terminarse. Un administrador debe cambiarle la fecha.' },
    { marca: 'atrasada', texto: 'Venció, pero quien la empezó aún la puede terminar.' },
    { estado: 'completada', texto: 'Terminada. La encuentras en Historial.' },
    { marca: 'urgente', texto: 'Si no tiene responsables, cualquiera del staff la puede tomar.' },
  ],
  admin: [
    { estado: 'noAsignado', texto: 'Nadie la tiene. Asígnala a alguien del staff.' },
    { estado: 'pendiente', texto: 'Asignada, pero nadie la empezó.' },
    { estado: 'enEjecucion', texto: 'Alguien ya marcó un paso. No se puede editar mientras tanto.' },
    { marca: 'porVencer', texto: 'Falta menos de 1 hora. Si nadie la empezó, sale en «Necesita tu atención».' },
    { estado: 'vencida', texto: 'Pasó la hora sin terminarse. Cámbiale la fecha o reasígnala.' },
    { marca: 'atrasada', texto: 'Venció, pero quien la empezó la puede terminar.' },
    { estado: 'completada', texto: 'Terminada. Puedes reabrirla si algo quedó mal.' },
    { marca: 'urgente', texto: 'Sin responsables, la ve todo el staff y la puede tomar cualquiera.' },
  ],
}

function Leyenda({ perfil, onGuia }: { perfil: Perfil; onGuia: () => void }) {
  return (
    <div className="leyenda-estados">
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

// H-51: recorrido guiado por perfil. Cada paso alumbra la parte marcada con data-recorrido.
const PASOS_RECORRIDO: Record<Perfil, PasoRecorrido[]> = {
  staff: [
    { objetivo: 'ahora', titulo: 'Lo que te toca ahora', texto: 'Esta tarjeta te dice qué tarea hacer y cuántos pasos te faltan. Toca el botón para abrirla.' },
    { objetivo: 'filtros', titulo: 'Filtra con un toque', texto: 'Cada color es un estado. Toca «Pendientes» o «Por vencer» para ver solo esas, y «Mostrar todas» para volver.' },
    { objetivo: 'tareas', titulo: 'Tus tareas', texto: 'Abre una tarea y marca sus pasos en el orden que quieras. Cuando estén todos, toca «Finalizar tarea».' },
    { objetivo: 'barra', titulo: 'Muévete por la app', texto: 'Aquí cambias entre tus tareas, lo que ya terminaste y tu perfil. El número rojo es lo que tienes por hacer.' },
    { objetivo: 'ayuda', titulo: '¿Dudas?', texto: 'En «Ayuda» ves qué significa cada estado y puedes repetir este recorrido cuando quieras.' },
  ],
  admin: [
    { objetivo: 'atencion', titulo: 'Lo que te necesita', texto: 'Aquí salen las vencidas, las que no tienen responsables y las que nadie empezó, con qué hacer en cada una.' },
    { objetivo: 'estados', titulo: 'Tareas por estado', texto: 'Cada tarjeta es un estado con su color y su número. Tócala para ver solo esas; «Mostrar todas» vuelve a la lista completa.' },
    { objetivo: 'crear', titulo: 'Crea una tarea', texto: 'Ponle lugar, hora, pasos y responsables. Si alguien ya tiene algo a esa hora, te avisamos.' },
    { objetivo: 'barra', titulo: 'Tablero, mapa y equipo', texto: 'En «Mapa» ves qué pasa en cada lugar del campus y en «Equipo» manejas las cuentas del staff.' },
    { objetivo: 'ayuda', titulo: '¿Dudas?', texto: 'En «Ayuda» ves qué significa cada estado y puedes repetir este recorrido cuando quieras.' },
  ],
}

// Ayuda de cada perfil: la guía sale sola la primera vez (H-40.a) y se reabre desde Perfil o «Ayuda».
export function useAyuda(perfil: Perfil) {
  const [abierta, setAbierta] = useState<'guia' | 'estados' | null>(() => (guiaVista(perfil) ? null : 'guia'))
  const cerrarGuia = useCallback(() => { marcarGuiaVista(perfil); setAbierta(null) }, [perfil])
  const hojas: ReactNode = abierta === 'guia' ? (
    <Recorrido key="guia" pasos={PASOS_RECORRIDO[perfil]} onFin={cerrarGuia} />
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
    <button className="boton-ayuda presionable" onClick={onClick} data-recorrido="ayuda">
      <IconoCirculo tipo="ayuda" /> Ayuda
    </button>
  )
}
