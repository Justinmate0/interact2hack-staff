import { useEffect, useState } from 'react'
import { m, useReducedMotion } from 'motion/react'
import type { Estado } from '../dominio/tareas'
import { correoValido, validarContrasena } from '../dominio/usuarios'
import { entrar, pedirRecuperacion, ponerContrasena } from '../datos/servicio'
import { Insignia } from '../componentes/Basicos'
import { IconoCirculo, type Icono } from '../componentes/iconos'
import { Hoja } from '../componentes/Hoja'
import { curva, escalon, ms, px } from '../componentes/movimiento'
import { Aviso } from '../componentes/Basicos'
import { Campo, CampoContrasena, Franja, Logo } from './comunes'

// Spec 10 (H-32, S-31): avisos de tareas que caen y se apilan detrás del logo, que pasa de borroso a nítido.
const AVISOS_INICIO: { estado: 'noAsignado' | 'pendiente' | 'porVencer' | 'enEjecucion' | 'completada'; titulo: string; detalle: string }[] = [
  { estado: 'noAsignado', titulo: 'Decorar el patio', detalle: 'Patio del Da Vinci · sin asignar' },
  { estado: 'pendiente', titulo: 'Armar el registro', detalle: 'Casa Blanca · pendiente' },
  { estado: 'porVencer', titulo: 'Entregar camisetas', detalle: 'Salón Azul · vence en 20 min' },
  { estado: 'completada', titulo: 'Probar el proyector', detalle: 'Salón Azul · completada' },
  { estado: 'enEjecucion', titulo: 'Revisar luces y sonido', detalle: 'Teatro Calderón · en ejecución' },
]

export function Arranque({ onSaltar }: { onSaltar?: () => void }) {
  const reducido = useReducedMotion() || ms('--duracion-hoja') === 0
  // H-32.e: el texto para lectores se pone después de montar, para que la región viva lo anuncie.
  const [anuncio, setAnuncio] = useState('')
  useEffect(() => { const id = setTimeout(() => setAnuncio('Cargando Staff Interact2Hack'), 50); return () => clearTimeout(id) }, [])
  // Tiempos derivados de los tokens (--duracion-inicio, --escalonado-inicio, --desenfoque-inicio).
  const total = ms('--duracion-inicio') / 1000
  const paso = ms('--escalonado-inicio') / 1000
  const ease = curva()
  useEffect(() => {
    if (!onSaltar) return
    const tecla = () => onSaltar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onSaltar])
  const n = AVISOS_INICIO.length
  return (
    <div className="arranque" role="status" aria-label="Cargando Staff Interact2Hack" onPointerDown={onSaltar}>
      <span className="solo-lector">{anuncio}</span>
      <div className="arranque-escena" aria-hidden="true">
        <m.div className="arranque-logo"
          initial={reducido ? false : { opacity: 0, filter: `blur(${px('--desenfoque-inicio')}px)`, scale: 1.12 }}
          animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
          transition={{ delay: total * 0.28, duration: total * 0.44, ease }}>
          <Logo grande />
        </m.div>
        {!reducido && (
          <div className="arranque-pila">
            {AVISOS_INICIO.map((a, i) => {
              const desdeArriba = n - 1 - i // el último en caer queda adelante; los demás asoman debajo, más chicos
              return (
                <m.div key={a.titulo} className={`aviso-inicio e-${a.estado}`} style={{ zIndex: i }}
                  initial={{ y: -480, opacity: 0, rotate: i % 2 ? 6 : -6 }}
                  animate={{ y: desdeArriba * 8, opacity: 1 - desdeArriba * 0.16, rotate: 0, scale: 1 - desdeArriba * 0.05 }}
                  // Resorte firme: cae rápido y rebota apenas, sin pasar del tope de --duracion-inicio.
                  transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.8, delay: i * paso }}>
                  {/* Al quedar atrás, su texto se apaga: solo asoma el borde, como una pila de avisos. */}
                  <m.span className="aviso-inicio-contenido" animate={{ opacity: desdeArriba > 0 ? 0 : 1 }}
                    transition={{ delay: (i + 1) * paso + ms('--duracion-media') / 1000, duration: ms('--duracion-media') / 1000 }}>
                    <IconoCirculo tipo={a.estado} />
                    <span className="aviso-inicio-texto"><span>{a.titulo}</span><span>{a.detalle}</span></span>
                  </m.span>
                </m.div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export function Cargando({ nombre }: { nombre: string }) {
  return (
    <div className="app" aria-busy="true">
      <Franja titulo="" compacto={false} nombre={nombre} />
      <main className="contenido">
        <div className="esqueleto titulo" /><div className="esqueleto" /><div className="esqueleto" /><div className="esqueleto" />
      </main>
    </div>
  )
}

const BENEFICIOS: { icono: Icono; texto: string }[] = [
  { icono: 'misTareas', texto: 'Ves qué te toca, dónde y para cuándo.' },
  { icono: 'completada', texto: 'Marcas cada paso desde el celular.' },
  { icono: 'porVencer', texto: 'Te avisamos antes de que algo venza.' },
]

const EJEMPLOS: { estado: Estado; titulo: string; lugar: string }[] = [
  { estado: 'enEjecucion', titulo: 'Revisar luces y sonido', lugar: 'Teatro Calderón de la Barca' },
  { estado: 'pendiente', titulo: 'Armar el registro de asistentes', lugar: 'Casa Blanca' },
  { estado: 'noAsignado', titulo: 'Decorar el patio', lugar: 'Patio del Da Vinci' },
  { estado: 'vencida', titulo: 'Entregar camisetas del staff', lugar: 'Salón Azul' },
  { estado: 'completada', titulo: 'Probar el proyector', lugar: 'Salón Azul' },
]

export function Bienvenida({ onEntro }: { onEntro: () => void }) {
  const [hoja, setHoja] = useState<'entrar' | 'recuperar' | null>(null)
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
      {/* H-53.a: tres beneficios cortos llenan el espacio entre la pila y el botón. */}
      <ul className="bienvenida-beneficios">
        {BENEFICIOS.map((b, i) => (
          <li key={b.texto} style={escalon(i)}><span className="beneficio-icono" aria-hidden="true"><IconoCirculo tipo={b.icono} /></span>{b.texto}</li>
        ))}
      </ul>
      <div className="bienvenida-acciones">
        <button className="boton blanco presionable" onClick={() => setHoja('entrar')}>Iniciar sesión</button>
        <p className="bienvenida-nota">No hay registro: tu cuenta la crea un administrador del Interact2Hack.</p>
      </div>
      {hoja === 'entrar' && (
        <Hoja titulo="Iniciar sesión" onCerrar={() => setHoja(null)}>
          {(cerrar) => <FormEntrar onEntro={() => cerrar(onEntro)} onOlvide={() => cerrar(() => setHoja('recuperar'))} />}
        </Hoja>
      )}
      {hoja === 'recuperar' && (
        <Hoja titulo="Recuperar contraseña" onCerrar={() => setHoja(null)}>
          {(cerrar) => <FormRecuperar onVolver={() => cerrar(() => setHoja('entrar'))} />}
        </Hoja>
      )}
    </div>
  )
}

function FormEntrar({ onEntro, onOlvide }: { onEntro: () => void; onOlvide: () => void }) {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const listo = correoValido(correo) && clave.length > 0
  const acceder = async () => {
    if (!listo || cargando) return
    setError(''); setCargando(true)
    try {
      await entrar(correo, clave)
      onEntro()
    } catch (e) {
      setCargando(false)
      setError(e instanceof Error ? e.message : 'No se pudo entrar. Intenta de nuevo.')
    }
  }
  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); void acceder() }}>
      {error && <Aviso tipo="error" icono="error">{error}</Aviso>}
      <Campo id="correo" etiqueta="Correo institucional" tipo="email" valor={correo} onCambiar={setCorreo} autoComplete="username" inputMode="email" />
      <CampoContrasena id="clave" etiqueta="Contraseña" valor={clave} onCambiar={setClave} />
      <button className="boton primario presionable" type="submit" disabled={!listo || cargando}>
        {cargando ? <><IconoCirculo tipo="cargando" /> Entrando…</> : 'Entrar'}
      </button>
      {!listo && !cargando && <p className="suave centrado">Escribe tu correo y tu contraseña para entrar.</p>}
      <button type="button" className="enlace" onClick={onOlvide}>¿Olvidaste tu contraseña?</button>
    </form>
  )
}

function FormRecuperar({ onVolver }: { onVolver: () => void }) {
  const [correo, setCorreo] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const enviar = async () => {
    if (!correoValido(correo) || enviando) return
    setEnviando(true); setError('')
    try { await pedirRecuperacion(correo) } catch (e) {
      // Por seguridad no se dice si el correo existe; solo se avisa si falló el envío en sí.
      if (e instanceof Error && /Demasiados|conexión/i.test(e.message)) { setError(e.message); setEnviando(false); return }
    }
    setEnviando(false); setEnviado(true)
  }
  if (enviado) {
    return (
      <div className="formulario">
        <Aviso tipo="exito" icono="exito">Si {correo.trim()} está registrado, le llegará un enlace para crear una contraseña nueva.</Aviso>
        <p className="suave">Revisa también la carpeta de spam. Si no te llega, un administrador te la puede cambiar desde Equipo.</p>
        <button className="boton secundario presionable" onClick={onVolver}>Volver a iniciar sesión</button>
      </div>
    )
  }
  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); void enviar() }}>
      {error && <Aviso tipo="error" icono="error">{error}</Aviso>}
      <p className="suave">Escribe tu correo institucional y te mandamos un enlace para cambiar tu contraseña.</p>
      <Campo id="correo-r" etiqueta="Correo institucional" tipo="email" valor={correo} onCambiar={setCorreo} autoComplete="username" inputMode="email" />
      <button className="boton primario presionable" type="submit" disabled={!correoValido(correo) || enviando}>{enviando ? 'Enviando…' : 'Enviar enlace'}</button>
      <button type="button" className="enlace" onClick={onVolver}>Volver</button>
    </form>
  )
}

// H-18.c: se abre desde el enlace del correo de recuperación.
export function NuevaContrasena({ onListo }: { onListo: () => void }) {
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const guardar = async () => {
    const m = validarContrasena(nueva, repetida)
    if (m) { setError(m); return }
    setGuardando(true); setError('')
    try { await ponerContrasena(nueva); window.history.replaceState(null, '', window.location.pathname); onListo() }
    catch (e) { setGuardando(false); setError(e instanceof Error ? e.message : 'No se pudo guardar.') }
  }
  return (
    <div className="bienvenida">
      <div className="bienvenida-arriba"><Logo grande /><p className="bienvenida-frase">Crea tu contraseña nueva.</p></div>
      <form className="formulario" onSubmit={(e) => { e.preventDefault(); void guardar() }}>
        {error && <Aviso tipo="error" icono="error">{error}</Aviso>}
        <CampoContrasena id="n-nueva" etiqueta="Contraseña nueva (mínimo 8 caracteres)" valor={nueva} onCambiar={setNueva} autocompletar="new-password" />
        <CampoContrasena id="n-repetir" etiqueta="Repite la contraseña nueva" valor={repetida} onCambiar={setRepetida} autocompletar="new-password" />
        <button className="boton primario presionable" type="submit" disabled={!nueva || !repetida || guardando}>{guardando ? 'Guardando…' : 'Guardar contraseña'}</button>
      </form>
    </div>
  )
}
