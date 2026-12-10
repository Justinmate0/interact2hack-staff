import { useState } from 'react'
import { resumenDisponibilidad, validarContrasena } from '../dominio/usuarios'
import { cambiarMiContrasena } from '../datos/servicio'
import { Hoja } from '../componentes/Hoja'
import { escalon, useFueraDeVista } from '../componentes/movimiento'
import { Avatar, CampoContrasena, EncabezadoCompacto, Titulo, type Comun, type Tema } from './comunes'

export function Perfil({ c }: { c: Comun }) {
  const [ref, fuera] = useFueraDeVista<HTMLHeadingElement>()
  const [clave, setClave] = useState(false)
  const [reiniciando, setReiniciando] = useState(false)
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
      {u.perfil === 'admin' && import.meta.env.VITE_MODO_DEMO === '1' && (
        <button className="boton secundario presionable entra" style={escalon(4)} onClick={() => setReiniciando(true)}>Reiniciar datos de ejemplo</button>
      )}
      <button className="boton peligro presionable entra" style={escalon(5)} onClick={c.salir}>Cerrar sesión</button>
      {reiniciando && (
        <Hoja titulo="¿Reiniciar los datos de ejemplo?" onCerrar={() => setReiniciando(false)}>
          {(cerrar) => (
            <div className="confirmacion">
              <p>Las tareas que no están completadas se ocultan y se cargan tareas de ejemplo nuevas. Las completadas se conservan.</p>
              <p className="suave">Es solo para la demostración. No lo uses durante el evento.</p>
              <button className="boton peligro presionable" disabled={!c.conectado} onClick={() => cerrar(c.reiniciar)}>Sí, reiniciar</button>
              <button className="boton secundario presionable" onClick={() => cerrar()}>Cancelar</button>
            </div>
          )}
        </Hoja>
      )}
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
  const [guardando, setGuardando] = useState(false)
  const guardar = async () => {
    const m = validarContrasena(nueva, repetida)
    if (m) { setError(m); return }
    setGuardando(true); setError('')
    try {
      await cambiarMiContrasena(c.usuario.correo, actual, nueva)
      onListo()
    } catch (e) {
      setGuardando(false)
      setError(e instanceof Error ? e.message : 'No se pudo cambiar la contraseña.')
    }
  }
  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); void guardar() }}>
      <CampoContrasena id="c-actual" etiqueta="Contraseña actual" valor={actual} onCambiar={setActual} />
      <CampoContrasena id="c-nueva" etiqueta="Contraseña nueva (mínimo 8 caracteres)" valor={nueva} onCambiar={setNueva} autocompletar="new-password" />
      <CampoContrasena id="c-repetir" etiqueta="Repite la contraseña nueva" valor={repetida} onCambiar={setRepetida} autocompletar="new-password" error={error} />
      <button className="boton primario presionable" type="submit" disabled={!actual || !nueva || !repetida || !c.conectado || guardando}>Guardar contraseña</button>
      {!c.conectado && <p className="suave">Sin conexión: no se puede guardar.</p>}
    </form>
  )
}
