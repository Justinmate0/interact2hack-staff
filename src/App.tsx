import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { isAuthRetryableFetchError, type Session } from '@supabase/supabase-js'
import { supabase, configurado, usuarioGuardado } from './datos/cliente'
import * as servicio from './datos/servicio'
import type { Datos } from './datos/servicio'
import * as cola from './datos/cola'
import { aplicarCola, type CambioNuevo } from './dominio/cola'
import { AvisoSuperior, type AvisoFlotante } from './componentes/AvisoSuperior'
import { ms } from './componentes/movimiento'
import type { Comun, Tema } from './pantallas/comunes'
import { Arranque, Bienvenida, Cargando, NuevaContrasena } from './pantallas/Entrada'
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

export function App() {
  const [sesion, setSesion] = useState<Session | null>(null)
  const [listoSesion, setListoSesion] = useState(false)
  const [recuperando, setRecuperando] = useState(false)
  const [datos, setDatos] = useState<Datos | null>(null)
  const [tema, setTema] = useState<Tema>(leerTema)
  const [fase, setFase] = useState<Fase>('arranque')
  const [inicioListo, setInicioListo] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setInicioListo(true), ms('--duracion-inicio'))
    return () => clearTimeout(id)
  }, [])
  const saltarInicio = useCallback(() => setInicioListo(true), [])
  const [aviso, setAviso] = useState<AvisoFlotante | null>(null)
  const [errorCarga, setErrorCarga] = useState('')
  const ahora = useAhora()
  const conectado = useConexion()
  // H-59: sin red y con la sesión vencida, se sigue con la cuenta guardada (solo copia y cola, sin llamadas).
  const [uidSinRed, setUidSinRed] = useState<string | null>(null)
  const idSesion = sesion?.user.id ?? uidSinRed
  const usuario = datos?.usuarios.find((u) => u.id === idSesion && u.activo) ?? null

  const avisar = useCallback((texto: string, tipo: AvisoFlotante['tipo'] = 'exito') => setAviso({ id: Date.now(), texto, tipo }), [])
  const quitarAviso = useCallback(() => setAviso(null), [])

  // Sesión real de Supabase Auth (H-18.a): sigue abierta al volver a entrar a la app.
  useEffect(() => {
    if (!configurado) { setListoSesion(true); return }
    const guardado = usuarioGuardado()
    const sinRed = (error?: unknown) => { if (guardado && (!navigator.onLine || isAuthRetryableFetchError(error))) setUidSinRed(guardado) }
    // Si la sesión no responde (red lenta, refresco que reintenta), a los 8 s se sigue sin ella (1,5 s si no hay red).
    const tope = setTimeout(() => { sinRed(); setListoSesion(true) }, navigator.onLine ? 8000 : 1500)
    const pedir = () => supabase.auth.getSession()
      .then(({ data, error }) => { setSesion(data.session); if (data.session) setUidSinRed(null); else if (error) sinRed(error); else sinRed() })
      .catch((e: unknown) => { setSesion(null); sinRed(e) })
    void pedir().finally(() => { clearTimeout(tope); setListoSesion(true) })
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      setSesion(s)
      if (s) setUidSinRed(null)
      if (evento === 'PASSWORD_RECOVERY') setRecuperando(true)
    })
    // Al volver la red se intenta renovar la sesión; si ya no sirve, se va a la bienvenida.
    const alVolver = () => {
      if (!usuarioGuardado()) { setUidSinRed(null); return }
      void supabase.auth.getSession().then(({ data: d, error }) => {
        if (d.session) { setSesion(d.session); setUidSinRed(null) } else if (!isAuthRetryableFetchError(error)) setUidSinRed(null)
      })
    }
    window.addEventListener('online', alVolver)
    return () => { clearTimeout(tope); data.subscription.unsubscribe(); window.removeEventListener('online', alVolver) }
  }, [])

  const sesionViva = useRef(false)
  sesionViva.current = !!sesion
  // Spec 17: lo que llega del servidor, con los cambios que esperan en este celular encima (H-58.a).
  const conCola = useCallback((d: Datos, uid: string): Datos => ({ ...d, tareas: aplicarCola(d.tareas, cola.leerCola(uid), uid) }), [])
  const recargar = useCallback(async () => {
    const uid = idSesion
    // H-59.b: sin sesión válida (modo sin red) ni siquiera se intenta: se usa la copia.
    const usarCopia = (e?: unknown) => {
      const copia = uid ? cola.leerCopia(uid) : null
      if (copia && uid) setDatos((actual) => actual ?? conCola(copia, uid))
      else if (e) setErrorCarga(e instanceof Error ? e.message : 'No se pudieron cargar los datos.')
      else setErrorCarga('Sin conexión. Conéctate para cargar tus tareas.')
    }
    if (uid && !sesionViva.current) { usarCopia(); return }
    try {
      const d = await servicio.cargarTodo(Date.now())
      // La copia es solo del staff: el administrador no trabaja sin conexión (R27).
      if (uid && d.usuarios.find((u) => u.id === uid)?.perfil === 'staff') cola.guardarCopia(uid, d)
      setDatos(uid ? conCola(d, uid) : d)
      setErrorCarga('')
    } catch (e) {
      if (e instanceof servicio.ErrorDeRed) usarCopia(e) // M4: una regla o un permiso no se tapan con datos viejos
      else setErrorCarga(e instanceof Error ? e.message : 'No se pudieron cargar los datos.')
    }
  }, [idSesion, conCola])

  // H-58.b: la cola se envía al abrir, al volver la conexión y después de cada cambio nuevo.
  const [pendientes, setPendientes] = useState(0)
  const [enviando, setEnviando] = useState(false)
  const enCurso = useRef<Promise<number> | null>(null)
  useEffect(() => { setPendientes(idSesion ? cola.leerCola(idSesion).length : 0) }, [idSesion])
  const enviar = useCallback(async (): Promise<number> => {
    if (!idSesion) return 0
    while (enCurso.current) await enCurso.current // uno a la vez; el siguiente toma lo que haya quedado
    if (cola.leerCola(idSesion).length === 0) { setPendientes(0); return 0 }
    if (!navigator.onLine || !sesionViva.current) return cola.leerCola(idSesion).length
    const uid = idSesion
    const trabajo = (async () => {
      setEnviando(true)
      try {
        const r = await cola.enviarCola(uid)
        setPendientes(r.quedan)
        // H-58.d: lo que el servidor no aceptó se avisa con su motivo.
        if (r.rechazados.length === 1) avisar(`No se guardó un cambio: ${r.rechazados[0]}`, 'error')
        else if (r.rechazados.length > 1) avisar(`No se guardaron ${r.rechazados.length} cambios: ${r.rechazados[0]}`, 'error')
        if (r.enviados || r.rechazados.length) await recargar()
        return r.quedan
      } finally { setEnviando(false) }
    })()
    enCurso.current = trabajo
    try { return await trabajo } finally { if (enCurso.current === trabajo) enCurso.current = null }
  }, [idSesion, avisar, recargar])
  const encolar = useCallback((c: CambioNuevo) => {
    if (!idSesion) return
    setPendientes(cola.encolar(idSesion, c).length)
    void enviar()
  }, [idSesion, enviar])
  // D3 de la revisión: con señal débil el navegador puede creer que hay red. Mientras queden cambios,
  // se reintenta solo cada vez más espaciado (5 s, 10 s, 20 s… hasta 2 min).
  const espera = useRef(5000)
  useEffect(() => {
    if (!pendientes || enviando || !conectado || !sesion) { if (!pendientes) espera.current = 5000; return }
    const id = setTimeout(() => { espera.current = Math.min(espera.current * 2, 120000); void enviar() }, espera.current)
    return () => clearTimeout(id)
  }, [pendientes, enviando, conectado, sesion, enviar])
  // Con la sesión renovada al volver la red, se manda lo pendiente.
  useEffect(() => { if (sesion) void enviar() }, [sesion, enviar])

  // Carga inicial al tener sesión, y en vivo después (H-17.a, H-17.b).
  useEffect(() => {
    if (!idSesion) { setDatos(null); setErrorCarga(''); return }
    void recargar().then(() => enviar())
    const parar = servicio.escucharCambios(() => void recargar())
    const volver = () => { if (document.visibilityState === 'visible') void enviar().then(() => recargar()) }
    document.addEventListener('visibilitychange', volver)
    window.addEventListener('online', volver)
    return () => { parar(); document.removeEventListener('visibilitychange', volver); window.removeEventListener('online', volver) }
  }, [idSesion, recargar, enviar])

  // Inicio animado (§7.16, spec 10). Un toque o una tecla lo adelanta.
  useEffect(() => {
    // H-32.b: el inicio dura lo que tarde más entre la animación (tope --duracion-inicio) y la sesión.
    if (fase === 'arranque' && listoSesion && inicioListo) setFase(idSesion ? 'cargando' : 'bienvenida')
  }, [fase, listoSesion, idSesion, inicioListo])
  useEffect(() => {
    if (fase === 'cargando' && usuario) setFase('app')
  }, [fase, usuario])
  useEffect(() => {
    if (tema === 'auto') document.documentElement.removeAttribute('data-tema')
    else document.documentElement.setAttribute('data-tema', tema)
    try { localStorage.setItem('i2h-tema', tema) } catch { /* ignorar */ }
  }, [tema])

  // H-18.b: si la cuenta se desactivó, se cierra la sesión con un mensaje.
  useEffect(() => {
    if (idSesion && datos && datos.usuarios.length > 0 && !usuario) {
      cola.borrarDeEsteCelular(idSesion); setUidSinRed(null) // H-59.c
      void servicio.salir()
      avisar('Tu cuenta ya no está activa. Habla con un administrador.', 'error')
      setFase('bienvenida')
    }
  }, [idSesion, datos, usuario, avisar])
  // Sin permiso para ver ningún perfil: la cuenta existe en Auth pero no tiene perfil.
  useEffect(() => {
    if (idSesion && datos && datos.usuarios.length === 0 && !errorCarga && fase === 'cargando') {
      const id = setTimeout(() => { cola.borrarDeEsteCelular(idSesion); setUidSinRed(null); void servicio.salir(); avisar('Tu cuenta no tiene perfil. Habla con un administrador.', 'error'); setFase('bienvenida') }, 4000)
      return () => clearTimeout(id)
    }
  }, [idSesion, datos, errorCarga, fase, avisar])

  // R13: suelta lo que este administrador dejó «en edición» al cerrar la pestaña.
  useEffect(() => {
    if (!idSesion || usuario?.perfil !== 'admin') return
    const f = () => void servicio.soltarMisEdiciones()
    window.addEventListener('pagehide', f)
    return () => window.removeEventListener('pagehide', f)
  }, [idSesion, usuario?.perfil])

  const cambiar = useCallback((f: (d: Datos) => Datos) => setDatos((d) => (d ? f(d) : d)), [])
  const salir = useCallback(async () => {
    if (usuario?.perfil === 'admin') await servicio.soltarMisEdiciones()
    // H-59.c: antes de salir se intenta mandar lo pendiente; después no queda nada de la cuenta en el celular.
    if (idSesion) { await enviar(); cola.borrarDeEsteCelular(idSesion) }
    await servicio.salir()
    setUidSinRed(null)
    setSesion(null); setDatos(null); setErrorCarga(''); setFase('bienvenida')
  }, [usuario?.perfil, idSesion, enviar])
  const reiniciar = useCallback(async () => {
    try { await servicio.reiniciarDemo(); await recargar(); avisar('Datos de ejemplo reiniciados.') }
    catch (e) { avisar(e instanceof Error ? e.message : 'No se pudo reiniciar.', 'error') }
  }, [avisar, recargar])
  const alEntrar = useCallback(() => setFase('cargando'), [])

  const comun = useMemo<Comun | null>(() => usuario && datos && ({
    datos, ahora, conectado, usuario, tema, setTema, salir: () => void salir(), reiniciar: () => void reiniciar(), avisar, cambiar, recargar,
    pendientes, enviando, encolar, enviar,
  }), [datos, ahora, conectado, usuario, tema, salir, reiniciar, avisar, cambiar, recargar, pendientes, enviando, encolar, enviar])

  let pantalla: ReactNode
  if (!configurado) {
    pantalla = <div className="arranque"><p>Falta configurar la conexión con el servidor (VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY).</p></div>
  } else if (recuperando && sesion) {
    pantalla = <NuevaContrasena onListo={() => { setRecuperando(false); avisar('Contraseña cambiada.') }} />
  } else if (fase === 'arranque' && inicioListo && !listoSesion) pantalla = <Cargando nombre="" /> // H-32.c: saltado, esperando la sesión
  else if (fase === 'arranque' || !listoSesion) pantalla = <Arranque onSaltar={saltarInicio} />
  else if (idSesion && errorCarga && !datos) pantalla = <ErrorDeCarga texto={errorCarga} onReintentar={() => void recargar()} onSalir={() => void salir()} />
  else if (fase === 'bienvenida' || !idSesion) pantalla = <Bienvenida onEntro={alEntrar} />
  else if (fase === 'cargando' || !comun) pantalla = <Cargando nombre={usuario?.nombre ?? ''} />
  else pantalla = comun.usuario.perfil === 'staff' ? <VistaStaff c={comun} /> : <VistaAdmin c={comun} />
  return (
    <LazyMotion features={domAnimation} strict><MotionConfig reducedMotion="user">
      {pantalla}
      {aviso && <AvisoSuperior aviso={aviso} onIr={quitarAviso} />}
    </MotionConfig></LazyMotion>
  )
}

function ErrorDeCarga({ texto, onReintentar, onSalir }: { texto: string; onReintentar: () => void; onSalir: () => void }) {
  return (
    <div className="arranque" role="alert">
      <p>{texto}</p>
      <button className="boton primario presionable" onClick={onReintentar}>Reintentar</button>
      <button className="boton secundario presionable" onClick={onSalir}>Cerrar sesión</button>
    </div>
  )
}
