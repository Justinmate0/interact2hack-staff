import { useState } from 'react'
import type { Tarea } from '../dominio/tareas'
import { estadoDe } from '../dominio/tareas'
import { LARGO_REPORTE, puedeReportarMas, reportesDe, validarReporte } from '../dominio/reportes'
import * as servicio from '../datos/servicio'
import { Aviso, formatoHora } from '../componentes/Basicos'
import { Hoja } from '../componentes/Hoja'
import { IconoCirculo } from '../componentes/iconos'
import { accion, nombreDe, type Comun } from './comunes'

// Spec 18 (R32, H-60.c, H-61.b): los avisos de una tarea. El administrador ve todos y los marca como vistos;
// el staff ve solo los suyos (la base de datos ya los filtra) y si alguien los vio.
export function ListaReportes({ c, t }: { c: Comun; t: Tarea }) {
  const lista = reportesDe(c.datos.reportes, t.id)
  const admin = c.usuario.perfil === 'admin'
  if (lista.length === 0) return null
  return (
    <section className="problemas" aria-label={admin ? 'Problemas reportados' : 'Tus avisos'}>
      <span className="etiqueta">{admin ? 'Problemas reportados' : 'Tus avisos'}</span>
      {lista.map((r) => (
        <div key={r.id} className={`problema-item ${r.vistoPor ? 'visto' : ''}`}>
          <div className="fila separada">
            <span className="negrita">{admin ? nombreDe(c, r.autorId) ?? 'Alguien del staff' : 'Avisaste'}</span>
            <span className="suave">{formatoHora(r.creado)}</span>
          </div>
          <p>«{r.texto}»</p>
          <div className="fila">
            {r.vistoPor ? (
              <span className="suave"><IconoCirculo tipo="completada" /> Visto{admin ? ` por ${nombreDe(c, r.vistoPor) ?? 'un administrador'}` : ' por un administrador'}</span>
            ) : admin ? (
              <button className="boton secundario chico presionable" disabled={!c.conectado}
                onClick={() => void accion(c, servicio.marcarReporteVisto(r.id), 'Aviso marcado como visto.')}>Marcar como visto</button>
            ) : (
              <span className="suave"><IconoCirculo tipo="porVencer" /> Todavía sin ver</span>
            )}
          </div>
        </div>
      ))}
    </section>
  )
}

// H-60.a a H-60.d: botón y hoja para avisar de un problema. Necesita conexión (no entra en la cola sin conexión).
export function ReportarProblema({ c, t }: { c: Comun; t: Tarea }) {
  const [abierto, setAbierto] = useState(false)
  const [texto, setTexto] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  if (estadoDe(t, c.ahora) === 'completada') return null
  const limite = puedeReportarMas(c.datos.reportes, t.id, c.usuario.id)
  const largo = texto.trim().replace(/\s+/g, ' ').length
  return (
    <>
      <button className="boton secundario presionable" disabled={!c.conectado || !limite.ok} onClick={() => { setTexto(''); setError(''); setAbierto(true) }}>
        <IconoCirculo tipo="problema" /> Reportar un problema
      </button>
      {!c.conectado && <p className="suave centrado">Para reportar un problema necesitas conexión.</p>}
      {c.conectado && !limite.ok && <p className="suave centrado">{limite.motivo}</p>}
      {abierto && (
        <Hoja titulo="Reportar un problema" onCerrar={() => setAbierto(false)}>
          {(cerrar) => (
            <form className="formulario" onSubmit={(e) => {
              e.preventDefault()
              const v = validarReporte(texto)
              if (!v.ok) { setError(v.motivo); return }
              setEnviando(true)
              void accion(c, servicio.reportarProblema(t.id, v.texto), 'Aviso enviado. Un administrador lo va a ver.').then((hecho) => {
                setEnviando(false)
                if (hecho) cerrar()
              })
            }}>
              <p>Cuéntale al administrador qué pasó en <strong>«{t.titulo}»</strong>. La tarea no cambia de estado y puedes seguir con ella.</p>
              <div className="campo">
                <label htmlFor="reporte-texto">Qué pasó</label>
                <textarea id="reporte-texto" rows={4} value={texto} autoFocus aria-invalid={!!error} aria-describedby={error ? 'reporte-e' : 'reporte-n'}
                  onChange={(e) => { setTexto(e.target.value); setError('') }} />
                <p id="reporte-n" className="suave contador-campo">{largo} de {LARGO_REPORTE}</p>
                {error && <p id="reporte-e" className="error-campo">{error}</p>}
              </div>
              {!c.conectado && <Aviso tipo="sin-conexion" icono="sinConexion">Sin conexión: no se puede enviar.</Aviso>}
              <button type="submit" className="boton primario presionable" disabled={enviando || !c.conectado}>
                {enviando ? <><IconoCirculo tipo="cargando" /> Enviando…</> : 'Enviar aviso'}
              </button>
              <button type="button" className="boton secundario presionable" onClick={() => cerrar()}>Cancelar</button>
            </form>
          )}
        </Hoja>
      )}
    </>
  )
}
