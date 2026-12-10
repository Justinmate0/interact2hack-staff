import { textoPendientes } from '../dominio/cola'
import { useRef, useState } from 'react'
import { MAX_NOMBRE, resumenDisponibilidad, validarArchivoFoto, validarContrasena, validarNombre } from '../dominio/usuarios'
import { cambiarMiContrasena, cambiarMiNombre, quitarMiFoto, subirMiFoto } from '../datos/servicio'
import { prepararFoto } from '../componentes/foto'
import { Aviso } from '../componentes/Basicos'
import { IconoCirculo } from '../componentes/iconos'
import { Hoja } from '../componentes/Hoja'
import { escalon, useFueraDeVista } from '../componentes/movimiento'
import { accion, Avatar, Campo, CampoContrasena, EncabezadoCompacto, Titulo, type Comun, type Tema } from './comunes'

export function Perfil({ c, onGuia, onEstados }: { c: Comun; onGuia: () => void; onEstados: () => void }) {
  const [confirmarSalir, setConfirmarSalir] = useState(false)
  const [ref, fuera] = useFueraDeVista<HTMLHeadingElement>()
  const [clave, setClave] = useState(false)
  const [reiniciando, setReiniciando] = useState(false)
  const [nombre, setNombre] = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const [errorFoto, setErrorFoto] = useState('')
  const archivo = useRef<HTMLInputElement>(null)
  const u = c.usuario
  const elegirFoto = async (f: File | undefined) => {
    if (!f) return
    const m = validarArchivoFoto(f.type, f.size)
    setErrorFoto(m)
    if (m) return
    setSubiendo(true)
    let imagen: Blob
    try {
      imagen = await prepararFoto(f)
    } catch (e) {
      setErrorFoto(e instanceof Error && e.message.startsWith('Este navegador') ? e.message : 'No se pudo leer esa imagen. Prueba con otra.')
      setSubiendo(false)
      return
    }
    try {
      await subirMiFoto(u.id, imagen)
      c.avisar('Foto guardada.')
    } catch (e) {
      setErrorFoto(e instanceof Error ? e.message : 'No se pudo subir la foto. Intenta de nuevo.') // H-28.c: el motivo debajo
    } finally {
      setSubiendo(false)
      if (archivo.current) archivo.current.value = ''
    }
  }
  return (
    <>
      <EncabezadoCompacto titulo="Perfil" fuera={fuera} />
      <Titulo texto="Perfil" refTitulo={ref} />
      <div className="tarjeta perfil entra" style={escalon(0)}>
        <Avatar nombre={u.nombre} foto={u.foto} tam="grande" />
        <div className="perfil-texto">
          <h2>{u.nombre}</h2>
          <p className="suave">{u.perfil === 'admin' ? (u.master ? 'Administrador master' : 'Administrador') : 'Staff'}</p>
          <p className="suave">{u.correo}</p>
          <p className="suave">{u.telefono}</p>
        </div>
      </div>
      <div className="tarjeta perfil-foto entra" style={escalon(1)}>
        <h2>Mi nombre y mi foto</h2>
        <p className="suave">El equipo los ve en las tareas y en Equipo. El correo y el teléfono los cambia un administrador.</p>
        <input ref={archivo} id="archivo-foto" type="file" accept="image/*" hidden onChange={(e) => void elegirFoto(e.target.files?.[0])} />
        <button className="boton secundario presionable" onClick={() => setNombre(true)}>Cambiar nombre</button>
        <button className="boton secundario presionable" disabled={!c.conectado || subiendo} onClick={() => archivo.current?.click()}>
          {subiendo ? <><IconoCirculo tipo="cargando" /> Subiendo…</> : u.foto ? 'Cambiar foto' : 'Poner foto'}
        </button>
        {u.foto && (
          <button className="boton secundario presionable" disabled={!c.conectado || subiendo} onClick={() => void accion(c, quitarMiFoto(), 'Foto quitada.')}>Quitar foto</button>
        )}
        {errorFoto && <Aviso tipo="error" icono="error">{errorFoto}</Aviso>}
        {!c.conectado && <p className="suave">Sin conexión: no se puede guardar.</p>}
      </div>
      {u.perfil === 'staff' && (
        <div className="tarjeta entra" style={escalon(1)}>
          <h2>Mi disponibilidad</h2>
          <p className="suave">{resumenDisponibilidad(u)}</p>
          <p className="suave">La define un administrador. Si no puedes asistir, avísale para que la cambie.</p>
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
      <div className="tarjeta entra" style={escalon(3)}>
        <h2>Ayuda</h2>
        <p className="suave">Repasa cómo funciona la app o qué significa cada estado.</p>
        <button className="boton secundario presionable" onClick={onGuia}>Ver la guía otra vez</button>
        <button className="boton secundario presionable" onClick={onEstados}>¿Qué significa cada estado?</button>
      </div>
      <button className="boton secundario presionable entra" style={escalon(3)} onClick={() => setClave(true)}>Cambiar mi contraseña</button>
      {u.perfil === 'admin' && import.meta.env.VITE_MODO_DEMO === '1' && (
        <button className="boton secundario presionable entra" style={escalon(4)} onClick={() => setReiniciando(true)}>Reiniciar datos de ejemplo</button>
      )}
      {/* H-59.c: con cambios sin enviar, cerrar sesión pide confirmación (se intentan mandar antes; lo que quede se pierde). */}
      {c.pendientes > 0 && <Aviso tipo="atencion" icono="atencion">Tienes {textoPendientes(c.pendientes)}. Si cierras sesión antes de que se envíen, se pierden.</Aviso>}
      {!confirmarSalir && (
        <button className="boton peligro presionable entra" style={escalon(5)} onClick={() => (c.pendientes > 0 ? setConfirmarSalir(true) : c.salir())}>Cerrar sesión</button>
      )}
      {confirmarSalir && (
        <div className="confirmacion">
          <button className="boton peligro presionable" onClick={c.salir}>Cerrar sesión igual</button>
          <button className="boton secundario presionable" onClick={() => setConfirmarSalir(false)}>Cancelar</button>
        </div>
      )}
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
      {nombre && (
        <Hoja titulo="Cambiar mi nombre" onCerrar={() => setNombre(false)}>
          {(cerrar) => <FormNombre c={c} onListo={() => cerrar(() => c.avisar('Nombre guardado.'))} />}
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

function FormNombre({ c, onListo }: { c: Comun; onListo: () => void }) {
  const [valor, setValor] = useState(c.usuario.nombre)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const guardar = async () => {
    const m = validarNombre(valor)
    if (m) { setError(m); return }
    setGuardando(true)
    const hecho = await accion(c, cambiarMiNombre(valor.trim()))
    setGuardando(false)
    if (hecho) onListo()
  }
  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); void guardar() }}>
      <Campo id="mi-nombre" etiqueta="Nombre completo" valor={valor} onCambiar={(v) => { setValor(v); setError('') }} error={error}
        autoComplete="name" autoFocus maxLength={MAX_NOMBRE} />
      <button className="boton primario presionable" type="submit" disabled={guardando || !c.conectado}>Guardar nombre</button>
      {!c.conectado && <p className="suave">Sin conexión: no se puede guardar.</p>}
    </form>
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
