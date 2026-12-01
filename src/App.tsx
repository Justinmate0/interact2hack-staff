import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { alCambiarEnOtraPestana, datosIniciales, guardarDatos, guardarSesion, leerDatos, leerSesion, type Datos } from './datos/almacen'
import type { Usuario } from './dominio/usuarios'
import { AvisoSuperior, type AvisoFlotante } from './componentes/AvisoSuperior'
import { ms } from './componentes/movimiento'
import type { Comun, Tema } from './pantallas/comunes'
import { Arranque, Bienvenida, Cargando } from './pantallas/Entrada'
import { VistaStaff } from './pantallas/Staff'
import { VistaAdmin } from './pantallas/Admin'

type Fase = 'arranque' | 'bienvenida' | 'cargando' | 'app'

function leerTema(): Tema {
  try { return (localStorage.getItem('i2h-tema') as Tema) || 'auto' } catch { return 'auto' }
}

function useAhora() {
  const [ahora, setAhora] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), 20000)
    return () => clearInterval(id)
  }, [])
  return ahora
}

function useConexion() {
  const [en, setEn] = useState(navigator.onLine)
  useEffect(() => {
    const a = () => setEn(true), b = () => setEn(false)
    window.addEventListener('online', a); window.addEventListener('offline', b)
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b) }
  }, [])
  return en
}

// R13: suelta las tareas que este administrador dejó «en edición» (pestaña cerrada a medias).
const soltarEdiciones = (d: Datos, id: string): Datos =>
  d.tareas.some((t) => t.enEdicionPor === id)
    ? { ...d, tareas: d.tareas.map((t) => (t.enEdicionPor === id ? { ...t, enEdicionPor: null } : t)) }
    : d

export function App() {
  const [datos, setDatos] = useState<Datos>(leerDatos)
  const [sesion, setSesion] = useState<string | null>(leerSesion)
  const [tema, setTema] = useState<Tema>(leerTema)
  const [fase, setFase] = useState<Fase>(() => (leerSesion() ? 'app' : 'arranque'))
  const [aviso, setAviso] = useState<AvisoFlotante | null>(null)
  const ahora = useAhora()
  const conectado = useConexion()
  const usuario = datos.usuarios.find((u) => u.id === sesion && u.activo) ?? null

  // Pantalla de arranque con el logo (§7.16). Con movimiento reducido pasa directo.
  useEffect(() => {
    if (fase !== 'arranque') return
    const id = setTimeout(() => setFase('bienvenida'), ms('--duracion-hoja') * 3)
    return () => clearTimeout(id)
  }, [fase])
  useEffect(() => alCambiarEnOtraPestana(setDatos), [])
  useEffect(() => {
    if (tema === 'auto') document.documentElement.removeAttribute('data-tema')
    else document.documentElement.setAttribute('data-tema', tema)
    try { localStorage.setItem('i2h-tema', tema) } catch { /* ignorar */ }
  }, [tema])
  // Si eliminan al usuario desde otra pestaña, se cierra su sesión.
  useEffect(() => {
    if (sesion && !usuario) { guardarSesion(null); setSesion(null); setFase('bienvenida') }
  }, [sesion, usuario])
  // Al cerrar la pestaña, suelta lo que estaba editando (R13).
  useEffect(() => {
    if (!sesion) return
    const f = () => guardarDatos(soltarEdiciones(leerDatos(), sesion))
    window.addEventListener('pagehide', f)
    return () => window.removeEventListener('pagehide', f)
  }, [sesion])

  const cambiar = useCallback((f: (d: Datos) => Datos) => {
    setDatos((d) => {
      const nuevo = f(d)
      if (nuevo !== d) guardarDatos(nuevo)
      return nuevo
    })
  }, [])
  const avisar = useCallback((texto: string, tipo: AvisoFlotante['tipo'] = 'exito') => setAviso({ id: Date.now(), texto, tipo }), [])
  const quitarAviso = useCallback(() => setAviso(null), [])
  const entrar = (u: Usuario) => {
    cambiar((d) => soltarEdiciones(d, u.id))
    guardarSesion(u.id); setSesion(u.id); setFase('cargando')
    setTimeout(() => setFase('app'), 450)
  }
  const salir = useCallback(() => {
    if (sesion) cambiar((d) => soltarEdiciones(d, sesion))
    guardarSesion(null); setSesion(null); setFase('bienvenida')
  }, [cambiar, sesion])
  const reiniciar = useCallback(() => {
    const d = datosIniciales(Date.now())
    guardarDatos(d); setDatos(d)
    avisar('Datos de ejemplo reiniciados.')
  }, [avisar])

  const comun = useMemo<Comun | null>(() => usuario && ({
    datos, ahora, conectado, usuario, tema, setTema, salir, reiniciar, avisar, cambiar,
  }), [datos, ahora, conectado, usuario, tema, salir, reiniciar, avisar, cambiar])

  let pantalla: ReactNode
  if (fase === 'arranque') pantalla = <Arranque />
  else if (fase === 'bienvenida' || !comun) pantalla = <Bienvenida usuarios={datos.usuarios} onEntrar={entrar} />
  else if (fase === 'cargando') pantalla = <Cargando nombre={comun.usuario.nombre} />
  else pantalla = comun.usuario.perfil === 'staff' ? <VistaStaff c={comun} /> : <VistaAdmin c={comun} />
  return (
    <>
      {pantalla}
      {aviso && <AvisoSuperior aviso={aviso} onIr={quitarAviso} />}
    </>
  )
}
