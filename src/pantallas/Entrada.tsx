import { useState } from 'react'
import type { Estado } from '../dominio/tareas'
import { autenticar, correoValido, type Usuario } from '../dominio/usuarios'
import { Insignia } from '../componentes/Basicos'
import { IconoCirculo } from '../componentes/iconos'
import { Hoja } from '../componentes/Hoja'
import { escalon } from '../componentes/movimiento'
import { Aviso } from '../componentes/Basicos'
import { Campo, CampoContrasena, Franja, Logo } from './comunes'

export function Arranque() {
  return <div className="arranque" aria-label="Cargando Staff Interact2Hack"><Logo grande /></div>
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

const EJEMPLOS: { estado: Estado; titulo: string; lugar: string }[] = [
  { estado: 'enEjecucion', titulo: 'Revisar luces y sonido', lugar: 'Teatro Calderón de la Barca' },
  { estado: 'pendiente', titulo: 'Armar el registro de asistentes', lugar: 'Casa Blanca' },
  { estado: 'noAsignado', titulo: 'Decorar el patio', lugar: 'Patio del Da Vinci' },
  { estado: 'vencida', titulo: 'Entregar camisetas del staff', lugar: 'Salón Azul' },
  { estado: 'completada', titulo: 'Probar el proyector', lugar: 'Salón Azul' },
]

// Cuentas de ejemplo para la demo: tocar una llena el formulario.
const CUENTAS = [
  { etiqueta: 'Master', correo: 'master@usfq.edu.ec', clave: 'master123' },
  { etiqueta: 'Carla (admin)', correo: 'carla.ruiz@usfq.edu.ec', clave: 'admin123' },
  { etiqueta: 'Ana (staff)', correo: 'ana.torres@estud.usfq.edu.ec', clave: 'staff123' },
  { etiqueta: 'Luis (staff)', correo: 'luis.vega@estud.usfq.edu.ec', clave: 'staff123' },
  { etiqueta: 'Mía (staff)', correo: 'mia.salazar@estud.usfq.edu.ec', clave: 'staff123' },
]

export function Bienvenida({ usuarios, onEntrar }: { usuarios: Usuario[]; onEntrar: (u: Usuario) => void }) {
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
      <div className="bienvenida-acciones">
        <button className="boton blanco presionable" onClick={() => setHoja('entrar')}>Iniciar sesión</button>
        <p className="bienvenida-nota">No hay registro: tu cuenta la crea un administrador del Interact2Hack.</p>
      </div>
      {hoja === 'entrar' && (
        <Hoja titulo="Iniciar sesión" onCerrar={() => setHoja(null)}>
          {(cerrar) => <FormEntrar usuarios={usuarios} onEntrar={(u) => cerrar(() => onEntrar(u))} onOlvide={() => cerrar(() => setHoja('recuperar'))} />}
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

function FormEntrar({ usuarios, onEntrar, onOlvide }: { usuarios: Usuario[]; onEntrar: (u: Usuario) => void; onOlvide: () => void }) {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const listo = correoValido(correo) && clave.length > 0
  const entrar = () => {
    if (!listo || cargando) return
    setError(''); setCargando(true)
    setTimeout(() => {
      const u = autenticar(usuarios, correo, clave)
      if (u) onEntrar(u)
      else { setCargando(false); setError('Correo o contraseña incorrectos.') }
    }, 600)
  }
  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); entrar() }}>
      {error && <Aviso tipo="error" icono="error">{error}</Aviso>}
      <Campo id="correo" etiqueta="Correo institucional" tipo="email" valor={correo} onCambiar={setCorreo} autoComplete="username" inputMode="email" />
      <CampoContrasena id="clave" etiqueta="Contraseña" valor={clave} onCambiar={setClave} />
      <button className="boton primario presionable" type="submit" disabled={!listo || cargando}>
        {cargando ? <><IconoCirculo tipo="cargando" /> Entrando…</> : 'Entrar'}
      </button>
      {!listo && !cargando && <p className="suave centrado">Escribe tu correo y tu contraseña para entrar.</p>}
      <button type="button" className="enlace" onClick={onOlvide}>¿Olvidaste tu contraseña?</button>
      <div className="cuentas-ejemplo">
        <span className="etiqueta">Cuentas de ejemplo del prototipo</span>
        <div className="resumen envuelve">
          {CUENTAS.map((c) => (
            <button key={c.correo} type="button" className="chip presionable" onClick={() => { setCorreo(c.correo); setClave(c.clave); setError('') }}>{c.etiqueta}</button>
          ))}
        </div>
      </div>
    </form>
  )
}

function FormRecuperar({ onVolver }: { onVolver: () => void }) {
  const [correo, setCorreo] = useState('')
  const [enviado, setEnviado] = useState(false)
  if (enviado) {
    return (
      <div className="formulario">
        <Aviso tipo="exito" icono="exito">Si {correo.trim()} está registrado, le llegará un enlace para crear una contraseña nueva.</Aviso>
        <p className="suave">En el prototipo no se envían correos. Mientras tanto, un administrador te la puede cambiar desde Equipo.</p>
        <button className="boton secundario presionable" onClick={onVolver}>Volver a iniciar sesión</button>
      </div>
    )
  }
  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); if (correoValido(correo)) setEnviado(true) }}>
      <p className="suave">Escribe tu correo institucional y te mandamos un enlace para cambiar tu contraseña (R4).</p>
      <Campo id="correo-r" etiqueta="Correo institucional" tipo="email" valor={correo} onCambiar={setCorreo} autoComplete="username" inputMode="email" />
      <button className="boton primario presionable" type="submit" disabled={!correoValido(correo)}>Enviar enlace</button>
      <button type="button" className="enlace" onClick={onVolver}>Volver</button>
    </form>
  )
}
