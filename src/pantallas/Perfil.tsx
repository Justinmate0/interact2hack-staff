import { useState } from 'react'
import { cambiarContrasenaPropia, resumenDisponibilidad } from '../dominio/usuarios'
import { Hoja } from '../componentes/Hoja'
import { escalon, useFueraDeVista } from '../componentes/movimiento'
import { actualizarUsuario, Avatar, CampoContrasena, EncabezadoCompacto, Titulo, type Comun, type Tema } from './comunes'

export function Perfil({ c }: { c: Comun }) {
  const [ref, fuera] = useFueraDeVista<HTMLHeadingElement>()
  const [clave, setClave] = useState(false)
  const u = c.usuario
  return (
    <>
      <EncabezadoCompacto titulo="Perfil" fuera={fuera} />
      <Titulo texto="Perfil" refTitulo={ref} />
      <div className="tarjeta perfil entra" style={escalon(0)}>
        <Avatar nombre={u.nombre} tam="grande" />
        <div className="perfil-texto">
          <h2>{u.nombre}</h2>
          <p className="suave">{u.perfil === 'admin' ? (u.master ? 'Administrador master' : 'Administrador') : 'Staff'}</p>
          <p className="suave">{u.correo}</p>
          <p className="suave">{u.telefono}</p>
        </div>
      </div>
      {u.perfil === 'staff' && (
        <div className="tarjeta entra" style={escalon(1)}>
          <h2>Mi disponibilidad</h2>
          <p className="suave">{resumenDisponibilidad(u)}</p>
          <p className="suave">La define un administrador. Si no puedes asistir, avísale para que la cambie (R6).</p>
        </div>
      )}
      <fieldset className="tarjeta entra" style={escalon(2)}>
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
      <button className="boton secundario presionable entra" style={escalon(3)} onClick={() => setClave(true)}>Cambiar mi contraseña</button>
      <button className="boton secundario presionable entra" style={escalon(4)} onClick={c.reiniciar}>Reiniciar datos de ejemplo</button>
      <button className="boton peligro presionable entra" style={escalon(5)} onClick={c.salir}>Cerrar sesión</button>
      {clave && (
        <Hoja titulo="Cambiar mi contraseña" onCerrar={() => setClave(false)}>
          {(cerrar) => <FormContrasenaPropia c={c} onListo={() => cerrar(() => c.avisar('Contraseña cambiada.'))} />}
        </Hoja>
      )}
    </>
  )
}

function FormContrasenaPropia({ c, onListo }: { c: Comun; onListo: () => void }) {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [error, setError] = useState('')
  const guardar = () => {
    const r = cambiarContrasenaPropia(c.usuario, actual, nueva, repetida)
    if (!r.ok) { setError(r.motivo); return }
    actualizarUsuario(c, r.usuario)
    onListo()
  }
  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); guardar() }}>
      <CampoContrasena id="c-actual" etiqueta="Contraseña actual" valor={actual} onCambiar={setActual} />
      <CampoContrasena id="c-nueva" etiqueta="Contraseña nueva (mínimo 8 caracteres)" valor={nueva} onCambiar={setNueva} autocompletar="new-password" />
      <CampoContrasena id="c-repetir" etiqueta="Repite la contraseña nueva" valor={repetida} onCambiar={setRepetida} autocompletar="new-password" error={error} />
      <button className="boton primario presionable" type="submit" disabled={!actual || !nueva || !repetida || !c.conectado}>Guardar contraseña</button>
      {!c.conectado && <p className="suave">Sin conexión: no se puede guardar.</p>}
    </form>
  )
}
