import { createContext, useCallback, useContext, useEffect, useState, type ReactNode, type RefObject } from 'react'
import type { Tarea } from '../dominio/tareas'
import { resumenPorVencer } from '../dominio/guia'
import type { Usuario } from '../dominio/usuarios'
import type { Datos } from '../datos/servicio'
import { textoPendientes, type CambioNuevo } from '../dominio/cola'
import type { AvisoFlotante } from '../componentes/AvisoSuperior'
import { Aviso } from '../componentes/Basicos'
import { IconoCirculo } from '../componentes/iconos'

export type Tema = 'auto' | 'claro' | 'oscuro'

export interface Comun {
  datos: Datos
  ahora: number
  conectado: boolean
  usuario: Usuario
  tema: Tema
  setTema: (t: Tema) => void
  salir: () => void
  reiniciar: () => void
  avisar: (texto: string, tipo?: AvisoFlotante['tipo']) => void
  cambiar: (f: (d: Datos) => Datos) => void // solo en pantalla (optimista); lo que vale es lo que guarda el servicio
  recargar: () => Promise<void>
  // Spec 17 (H-58): cambios del staff que esperan en este celular. encolar los guarda y los envía si hay red;
  // enviar devuelve cuántos quedan sin enviar.
  pendientes: number
  enviando: boolean
  encolar: (c: CambioNuevo) => void
  enviar: () => Promise<number>
}

// Ejecuta una acción del servicio. Si el servidor la rechaza, avisa el motivo y vuelve a mostrar los datos reales (H-17.c).
export async function accion(c: Comun, trabajo: Promise<unknown>, exito?: string): Promise<boolean> {
  try {
    await trabajo
    await c.recargar()
    if (exito) c.avisar(exito)
    return true
  } catch (e) {
    c.avisar(e instanceof Error ? e.message : 'No se pudo completar la acción.', 'error')
    await c.recargar()
    return false
  }
}

export const iniciales = (nombre: string) => nombre.split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase()
export const nombreDe = (c: Comun, id: string | null | undefined) => c.datos.usuarios.find((u) => u.id === id)?.nombre

export function Logo({ grande = false }: { grande?: boolean }) {
  return <span className={`logo ${grande ? 'logo-grande' : ''}`}>Interact<b>2</b>Hack</span>
}

// R2, N-21: la foto si la hay; si no, o si no carga, las iniciales.
export function Avatar({ nombre, foto, tam = '' }: { nombre: string; foto?: string | null; tam?: '' | 'chico' | 'grande' }) {
  const [rota, setRota] = useState<string | null>(null)
  if (foto && rota !== foto) {
    return <img className={`avatar con-foto ${tam}`} src={foto} alt="" aria-hidden="true" loading="lazy" decoding="async" onError={() => setRota(foto)} />
  }
  return <span className={`avatar ${tam}`} aria-hidden="true">{iniciales(nombre)}</span>
}

export function Franja({ titulo, compacto, nombre }: { titulo: string; compacto: boolean; nombre: string }) {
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

export function Titulo({ texto, refTitulo, children, accion }: { texto: string; refTitulo: RefObject<HTMLHeadingElement | null>; children?: ReactNode; accion?: ReactNode }) {
  return (
    <div className="encabezado">
      <div className="encabezado-fila">
        <h1 ref={refTitulo}>{texto}</h1>
        {accion}
      </div>
      {children}
    </div>
  )
}

export function EstadoVacio({ texto }: { texto: string }) {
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

// H-38.b: el aviso resumido de tareas por vencer, tocable para filtrar.
export function AvisoPorVencer({ texto, onVer }: { texto: string; onVer?: () => void }) {
  if (!onVer) {
    return <div className="aviso por-vencer" role="status"><IconoCirculo tipo="porVencer" /><div>{texto}</div></div>
  }
  return (
    <div role="status">
      <button className="aviso por-vencer aviso-boton presionable" onClick={onVer}>
        <IconoCirculo tipo="porVencer" />
        <span>{texto}</span>
        <span className="aviso-ver">Ver</span>
      </button>
    </div>
  )
}

// H-38: sin conexión primero (prioridad alta) y un solo aviso que resume las tareas por vencer.
export function AvisosSuperiores({ c, tareasStaff, onPorVencer }: { c: Comun; tareasStaff?: Tarea[]; onPorVencer?: () => void }) {
  const resumen = resumenPorVencer(tareasStaff ?? [], c.ahora)
  // H-58.c: sin conexión la cuenta sale enseguida; con conexión, solo si tarda (así no salta con cada toque).
  const [demora, setDemora] = useState(false)
  useEffect(() => {
    if (!c.pendientes || !c.conectado) { setDemora(false); return }
    const id = setTimeout(() => setDemora(true), 1500)
    return () => clearTimeout(id)
  }, [c.pendientes, c.conectado])
  const verPendientes = c.pendientes > 0 && (!c.conectado || demora)
  return (
    <>
      {!c.conectado && (
        <Aviso tipo="sin-conexion" icono="sinConexion">
          {c.usuario.perfil === 'staff'
            ? 'Sin conexión. Puedes seguir marcando pasos: se guardan en este celular.'
            : 'Sin conexión a internet. No puedes guardar cambios hasta que vuelva.'}
        </Aviso>
      )}
      {verPendientes && (
        <Aviso tipo="atencion" icono={c.enviando ? 'cargando' : 'atencion'}>
          {!c.conectado ? `${textoPendientes(c.pendientes)}. Se envían solos cuando vuelva la conexión.`
            : c.enviando ? `${textoPendientes(c.pendientes)}. Enviando…` : `${textoPendientes(c.pendientes)}. Se vuelve a intentar solo.`}
        </Aviso>
      )}
      {resumen.cantidad > 0 && <AvisoPorVencer texto={resumen.texto} onVer={onPorVencer} />}
    </>
  )
}

// Comunica a la franja si el título salió de la vista (DESIGN.md §7.15).
const FranjaCtx = createContext<(titulo: string, fuera: boolean) => void>(() => {})
export const ProveedorFranja = FranjaCtx.Provider
export function EncabezadoCompacto({ titulo, fuera }: { titulo: string; fuera: boolean }) {
  const avisarFranja = useContext(FranjaCtx)
  useEffect(() => { avisarFranja(titulo, fuera) }, [avisarFranja, titulo, fuera])
  return null
}
export function useFranja() {
  const [estado, setEstado] = useState({ titulo: '', fuera: false })
  const set = useCallback((titulo: string, fuera: boolean) => setEstado({ titulo, fuera }), [])
  return { ...estado, set }
}

// Campo de contraseña con botón para mostrarla.
export function CampoContrasena({ id, etiqueta, valor, onCambiar, error, autocompletar = 'current-password' }: {
  id: string; etiqueta: string; valor: string; onCambiar: (v: string) => void; error?: string; autocompletar?: string
}) {
  const [ver, setVer] = useState(false)
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <div className="campo-con-boton">
        <input id={id} type={ver ? 'text' : 'password'} value={valor} autoComplete={autocompletar}
          aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} onChange={(e) => onCambiar(e.target.value)} />
        <button type="button" className="boton-campo" onClick={() => setVer(!ver)} aria-pressed={ver}>{ver ? 'Ocultar' : 'Mostrar'}</button>
      </div>
      {error && <p id={`${id}-e`} className="error-campo">{error}</p>}
    </div>
  )
}

export function Campo({ id, etiqueta, valor, onCambiar, error, tipo = 'text', ayuda, ...resto }: {
  id: string; etiqueta: string; valor: string; onCambiar: (v: string) => void; error?: string; tipo?: string; ayuda?: string
  autoComplete?: string; inputMode?: 'text' | 'email' | 'tel' | 'numeric'; autoFocus?: boolean; maxLength?: number
}) {
  const desc = [error ? `${id}-e` : '', ayuda ? `${id}-a` : ''].filter(Boolean).join(' ') || undefined
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <input id={id} type={tipo} value={valor} aria-invalid={!!error} aria-describedby={desc} onChange={(e) => onCambiar(e.target.value)} {...resto} />
      {ayuda && <p id={`${id}-a`} className="suave ayuda">{ayuda}</p>}
      {error && <p id={`${id}-e`} className="error-campo">{error}</p>}
    </div>
  )
}

// Refleja un cambio en pantalla al instante (optimista). Lo que vale lo decide el servidor al recargar.
export const reflejarTarea = (c: Comun, t: Tarea) => c.cambiar((d) => ({ ...d, tareas: d.tareas.map((x) => (x.id === t.id ? t : x)) }))
