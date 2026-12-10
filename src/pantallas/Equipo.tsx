import { useState } from 'react'
import { estadoDe } from '../dominio/tareas'
import {
  DIAS, disponibilidadCompleta, generarContrasena, puedeEliminarUsuario, resumenDisponibilidad, validarContrasena, validarUsuario,
  type Perfil, type Rango, type Usuario,
} from '../dominio/usuarios'
import * as servicio from '../datos/servicio'
import { Aviso, Insignia } from '../componentes/Basicos'
import { IconoCirculo } from '../componentes/iconos'
import { Hoja } from '../componentes/Hoja'
import { escalon, useFueraDeVista } from '../componentes/movimiento'
import { accion, Avatar, Campo, EncabezadoCompacto, PorConfirmar, Titulo, type Comun } from './comunes'

type Hojas = { tipo: 'nuevo' } | { tipo: 'ficha'; id: string } | null

export function Equipo({ c }: { c: Comun }) {
  const [ref, fuera] = useFueraDeVista<HTMLHeadingElement>()
  const [hoja, setHoja] = useState<Hojas>(null)
  const activos = c.datos.usuarios.filter((u) => u.activo)
  const staff = activos.filter((u) => u.perfil === 'staff')
  const admins = activos.filter((u) => u.perfil === 'admin')
  const ficha = hoja?.tipo === 'ficha' ? activos.find((u) => u.id === hoja.id) : undefined
  let n = 0
  return (
    <>
      <EncabezadoCompacto titulo="Equipo" fuera={fuera} />
      <Titulo texto="Equipo" refTitulo={ref}
        accion={<button className="boton primario chico presionable" onClick={() => setHoja({ tipo: 'nuevo' })}><IconoCirculo tipo="crear" /> Nuevo usuario</button>}>
        <p className="suave">Las cuentas las crea un administrador: no hay registro abierto (R2).</p>
      </Titulo>

      <h2 className="subtitulo">Staff · {staff.length}</h2>
      <div className="lista rejilla">
        {staff.map((u) => {
          const vivas = c.datos.tareas.filter((t) => !t.eliminada)
          const suyas = vivas.filter((t) => t.responsables.includes(u.id) && estadoDe(t, c.ahora) !== 'completada')
          const ejecuta = vivas.find((t) => t.ejecutaPor === u.id && estadoDe(t, c.ahora) === 'enEjecucion')
          const hechas = vivas.filter((t) => t.completadaPor === u.id).length
          return (
            <button key={u.id} className="tarjeta presionable entra" style={escalon(n++)} onClick={() => setHoja({ tipo: 'ficha', id: u.id })}>
              <div className="persona">
                <Avatar nombre={u.nombre} />
                <div className="persona-texto">
                  <h2>{u.nombre}</h2>
                  <span className="suave">{resumenDisponibilidad(u)}</span>
                </div>
              </div>
              <p className="suave">{suyas.length} por hacer · {hechas} completadas</p>
              {ejecuta && <div className="fila mini-tarea"><Insignia estado="enEjecucion" /><span>{ejecuta.titulo}</span></div>}
            </button>
          )
        })}
      </div>

      <h2 className="subtitulo">Administradores · {admins.length}</h2>
      <div className="lista rejilla">
        {admins.map((u) => (
          <button key={u.id} className="tarjeta presionable entra" style={escalon(n++)} onClick={() => setHoja({ tipo: 'ficha', id: u.id })}>
            <div className="persona">
              <Avatar nombre={u.nombre} />
              <div className="persona-texto">
                <h2>{u.nombre}{u.id === c.usuario.id && ' (tú)'}</h2>
                <span className="suave">{u.correo}</span>
              </div>
            </div>
            {u.master && <span className="insignia marca-master">Master</span>}
          </button>
        ))}
      </div>

      {hoja?.tipo === 'nuevo' && (
        <Hoja titulo="Nuevo usuario" onCerrar={() => setHoja(null)}>
          {(cerrar) => <NuevoUsuario c={c} onListo={() => cerrar()} />}
        </Hoja>
      )}
      {ficha && (
        <Hoja titulo={ficha.nombre} onCerrar={() => setHoja(null)}>
          {(cerrar) => <FichaUsuario c={c} u={ficha} onCerrar={cerrar} />}
        </Hoja>
      )}
    </>
  )
}

interface Borrador {
  nombre: string
  correo: string
  telefono: string
  perfil: Perfil
  contrasena: string
  entrega: 'correo' | 'persona'
  disponibilidad: (Rango | null)[]
}

function NuevoUsuario({ c, onListo }: { c: Comun; onListo: () => void }) {
  const [creado, setCreado] = useState<Usuario | null>(null)
  if (creado) {
    return (
      <div className="confirmacion entra">
        <Aviso tipo="exito" icono="exito">Usuario creado: {creado.nombre}.</Aviso>
        <div className="credenciales">
          <span className="etiqueta">Correo</span><code>{creado.correo}</code>
          <span className="etiqueta">Contraseña inicial</span><code>{creado.contrasena}</code>
        </div>
        {creado.entrega === 'correo'
          ? <p className="suave">En la versión final se le envían por correo. En el prototipo no se envían correos: cópialas si las necesitas.</p>
          : <p className="suave">Dáselas en persona. Al entrar, puede cambiar la contraseña desde su perfil (R4).</p>}
        <button className="boton primario presionable" onClick={onListo}>Listo</button>
      </div>
    )
  }
  return (
    <FormUsuario c={c} onGuardar={async (b) => {
      const u: Usuario = {
        id: '', nombre: b.nombre.trim(), correo: b.correo.trim().toLowerCase(), telefono: b.telefono.replace(/\s/g, ''),
        perfil: b.perfil, contrasena: b.contrasena, activo: true, entrega: b.entrega,
        disponibilidad: b.perfil === 'staff' ? b.disponibilidad : undefined,
      }
      const hecho = await accion(c, servicio.crearUsuario({
        nombre: u.nombre, correo: u.correo, telefono: u.telefono, perfil: u.perfil, contrasena: b.contrasena,
        entrega: b.entrega, disponibilidad: u.disponibilidad,
      }), 'Usuario creado.')
      if (hecho) setCreado(u)
    }} />
  )
}

function FormUsuario({ c, u, onGuardar, onCancelar }: { c: Comun; u?: Usuario; onGuardar: (b: Borrador) => void | Promise<void>; onCancelar?: () => void }) {
  const [b, setB] = useState<Borrador>({
    nombre: u?.nombre ?? '', correo: u?.correo ?? '', telefono: u?.telefono ?? '', perfil: u?.perfil ?? 'staff',
    contrasena: u ? '' : generarContrasena(), entrega: u?.entrega ?? 'correo',
    disponibilidad: u?.disponibilidad ?? disponibilidadCompleta(),
  })
  const [intento, setIntento] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => setB((x) => ({ ...x, [k]: v }))
  const errores = validarUsuario(b, c.datos.usuarios, u?.id)
  const errClave = !u ? validarContrasena(b.contrasena) : ''
  const errDispo = b.perfil === 'staff' && b.disponibilidad.some((r) => r && r.desde >= r.hasta) ? 'En cada día, la hora de inicio debe ser antes que la de fin.' : ''
  const ver = (e?: string) => (intento ? e : undefined)
  const guardar = async () => {
    setIntento(true)
    if (Object.keys(errores).length || errClave || errDispo || guardando) return
    setGuardando(true)
    try { await onGuardar(b) } finally { setGuardando(false) }
  }
  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); void guardar() }}>
      {!u && (
        <fieldset className="grupo-campos">
          <legend className="etiqueta">Perfil</legend>
          <div className="segmentos dos">
            {(['staff', 'admin'] as Perfil[]).map((p) => (
              <label key={p} className="segmento">
                <input type="radio" name="perfil" checked={b.perfil === p} onChange={() => set('perfil', p)} />
                <span>{p === 'staff' ? 'Staff' : 'Administrador'}</span>
              </label>
            ))}
          </div>
          <p className="suave">Cada usuario tiene un solo perfil (R1).</p>
        </fieldset>
      )}
      <Campo id="u-nombre" etiqueta="Nombre completo" valor={b.nombre} onCambiar={(v) => set('nombre', v)} error={ver(errores.nombre)} autoComplete="off" />
      <Campo id="u-correo" etiqueta="Correo institucional" tipo="email" valor={b.correo} onCambiar={(v) => set('correo', v)} error={ver(errores.correo)} autoComplete="off" inputMode="email" />
      <Campo id="u-tel" etiqueta="Celular" tipo="tel" valor={b.telefono} onCambiar={(v) => set('telefono', v)} error={ver(errores.telefono)} autoComplete="off" inputMode="tel" ayuda="10 dígitos. El staff lo ve para coordinar (R26)." />
      {!u && (
        <>
          <div className="campo">
            <label htmlFor="u-clave">Contraseña inicial</label>
            <div className="campo-con-boton">
              <input id="u-clave" type="text" value={b.contrasena} autoComplete="off" aria-invalid={!!ver(errClave)} onChange={(e) => set('contrasena', e.target.value)} />
              <button type="button" className="boton-campo" onClick={() => set('contrasena', generarContrasena())}>Generar</button>
            </div>
            {ver(errClave) && <p className="error-campo">{errClave}</p>}
          </div>
          <fieldset className="grupo-campos">
            <legend className="etiqueta">¿Cómo le entregas las credenciales? (R4)</legend>
            <div className="segmentos dos">
              {(['correo', 'persona'] as const).map((x) => (
                <label key={x} className="segmento">
                  <input type="radio" name="entrega" checked={b.entrega === x} onChange={() => set('entrega', x)} />
                  <span>{x === 'correo' ? 'Enviar por correo' : 'Se las doy yo'}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </>
      )}
      {b.perfil === 'staff' && (
        <EditorDisponibilidad valor={b.disponibilidad} onCambiar={(v) => set('disponibilidad', v)} error={ver(errDispo)} />
      )}
      <button className="boton primario presionable" type="submit" disabled={!c.conectado || guardando}>{guardando ? 'Guardando…' : u ? 'Guardar cambios' : 'Crear usuario'}</button>
      {onCancelar && <button type="button" className="boton secundario presionable" onClick={onCancelar}>Cancelar</button>}
      {!c.conectado && <p className="suave">Sin conexión: no se puede guardar.</p>}
    </form>
  )
}

// R5, S-25: un rango de horas por día.
function EditorDisponibilidad({ valor, onCambiar, error }: { valor: (Rango | null)[]; onCambiar: (v: (Rango | null)[]) => void; error?: string }) {
  const cambiarDia = (n: number, r: Rango | null) => onCambiar(valor.map((x, i) => (i === n ? r : x)))
  const lunes = valor[1]
  return (
    <fieldset className="grupo-campos disponibilidad">
      <legend className="etiqueta">Disponibilidad (un horario por día)</legend>
      {DIAS.map((d) => {
        const r = valor[d.n]
        return (
          <div key={d.n} className={`dia ${r ? '' : 'apagado'}`}>
            <label className="opcion dia-nombre">
              <input type="checkbox" checked={!!r} onChange={(e) => cambiarDia(d.n, e.target.checked ? { desde: '08:00', hasta: '22:00' } : null)} />
              {d.nombre}
            </label>
            {r ? (
              <span className="dia-horas">
                <input type="time" aria-label={`${d.nombre}, desde`} value={r.desde} onChange={(e) => cambiarDia(d.n, { ...r, desde: e.target.value })} />
                <span aria-hidden="true">a</span>
                <input type="time" aria-label={`${d.nombre}, hasta`} value={r.hasta} onChange={(e) => cambiarDia(d.n, { ...r, hasta: e.target.value })} />
              </span>
            ) : <span className="suave">No disponible</span>}
          </div>
        )
      })}
      {lunes && <button type="button" className="enlace" onClick={() => onCambiar(valor.map(() => ({ ...lunes })))}>Usar el horario del lunes en todos los días</button>}
      {error && <p className="error-campo">{error}</p>}
    </fieldset>
  )
}

function FichaUsuario({ c, u, onCerrar }: { c: Comun; u: Usuario; onCerrar: (despues?: () => void) => void }) {
  const [modo, setModo] = useState<'ver' | 'editar' | 'clave' | 'eliminar'>('ver')
  const [clave, setClave] = useState('')
  const [errClave, setErrClave] = useState('')
  const borrar = puedeEliminarUsuario(u, c.usuario.id)
  const vivas = c.datos.tareas.filter((t) => !t.eliminada)
  const suyas = vivas.filter((t) => t.responsables.includes(u.id) && estadoDe(t, c.ahora) !== 'completada')
  const hechas = vivas.filter((t) => t.completadaPor === u.id)
  const quedanSolas = suyas.filter((t) => t.responsables.length === 1).length

  if (modo === 'editar') {
    return (
      <FormUsuario c={c} u={u} onCancelar={() => setModo('ver')} onGuardar={async (b) => {
        const hecho = await accion(c, servicio.editarUsuario({
          id: u.id, nombre: b.nombre.trim(), correo: b.correo.trim().toLowerCase(), telefono: b.telefono.replace(/\s/g, ''),
          disponibilidad: u.perfil === 'staff' ? b.disponibilidad : u.disponibilidad,
        }), 'Cambios guardados.')
        if (hecho) setModo('ver')
      }} />
    )
  }
  if (modo === 'clave') {
    return (
      <form className="formulario" onSubmit={(e) => {
        e.preventDefault()
        const m = validarContrasena(clave)
        if (m) { setErrClave(m); return }
        void accion(c, servicio.cambiarContrasenaAjena(u.id, clave), `Contraseña de ${u.nombre} cambiada.`).then((hecho) => {
          if (hecho) { setModo('ver'); setClave('') }
        })
      }}>
        <p className="suave">Úsalo cuando alguien olvidó su contraseña (R4). Dísela en persona.</p>
        <div className="campo">
          <label htmlFor="f-clave">Contraseña nueva</label>
          <div className="campo-con-boton">
            <input id="f-clave" type="text" value={clave} autoComplete="off" aria-invalid={!!errClave} onChange={(e) => { setClave(e.target.value); setErrClave('') }} />
            <button type="button" className="boton-campo" onClick={() => setClave(generarContrasena())}>Generar</button>
          </div>
          {errClave && <p className="error-campo">{errClave}</p>}
        </div>
        <button className="boton primario presionable" type="submit" disabled={!c.conectado}>Guardar contraseña</button>
        <button type="button" className="boton secundario presionable" onClick={() => setModo('ver')}>Cancelar</button>
      </form>
    )
  }
  if (modo === 'eliminar') {
    return (
      <div className="confirmacion">
        <p><strong>{u.nombre}</strong> ya no podrá entrar.</p>
        <ul className="lista-puntos">
          <li>Sus {hechas.length} tareas completadas se conservan con su nombre.</li>
          <li>Sale de {suyas.length} {suyas.length === 1 ? 'tarea pendiente' : 'tareas pendientes'}{quedanSolas ? `; ${quedanSolas} quedan sin asignar` : ''}.</li>
        </ul>
        <PorConfirmar id="S-24" />
        <button className="boton peligro presionable" disabled={!borrar.ok || !c.conectado} onClick={() => onCerrar(() => {
          void accion(c, servicio.ponerActivo(u.id, false), `${u.nombre} fue eliminado.`)
        })}>Sí, eliminar</button>
        <button className="boton secundario presionable" onClick={() => setModo('ver')}>Cancelar</button>
      </div>
    )
  }
  return (
    <div className="formulario">
      <div className="persona">
        <Avatar nombre={u.nombre} tam="grande" />
        <div className="persona-texto">
          <span className="suave">{u.perfil === 'admin' ? (u.master ? 'Administrador master' : 'Administrador') : 'Staff'}</span>
          <span>{u.correo}</span>
          <a className="enlace-tel" href={`tel:${u.telefono}`}>{u.telefono}</a>
        </div>
      </div>
      {u.perfil === 'staff' && (
        <>
          <div>
            <span className="etiqueta">Disponibilidad</span>
            <ul className="horario">
              {DIAS.map((d) => {
                const r = u.disponibilidad ? u.disponibilidad[d.n] : { desde: '00:00', hasta: '23:59' }
                return <li key={d.n} className={r ? '' : 'apagado'}><span>{d.nombre}</span><span>{r ? `${r.desde} a ${r.hasta}` : 'No disponible'}</span></li>
              })}
            </ul>
          </div>
          <div>
            <span className="etiqueta">Tareas por hacer · {suyas.length}</span>
            {suyas.length === 0 && <p className="suave">Ninguna.</p>}
            {suyas.map((t) => <div key={t.id} className="fila mini-tarea"><Insignia estado={estadoDe(t, c.ahora)} /><span>{t.titulo}</span></div>)}
          </div>
        </>
      )}
      <div className="acciones-detalle">
        <button className="boton primario presionable" onClick={() => setModo('editar')}>Editar datos</button>
        {u.id !== c.usuario.id && <button className="boton secundario presionable" onClick={() => setModo('clave')}>Cambiar contraseña</button>}
        <button className="boton peligro presionable" disabled={!borrar.ok} onClick={() => setModo('eliminar')}>Eliminar usuario</button>
        {!borrar.ok && <p className="suave centrado">{borrar.motivo}</p>}
      </div>
    </div>
  )
}
