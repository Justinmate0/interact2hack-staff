// Spec 09: mapa 3D del campus con MapLibre y el estilo «Liberty» de OpenFreeMap (gratis, sin clave).
// Se carga con React.lazy: MapLibre solo se descarga al abrir esta vista (H-31.d).
// No usa GPS ni muestra personas (H-29.e): solo los lugares que ubicó un administrador.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import maplibregl, { type Map as MapaGL } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { CENTRO_CAMPUS, resumenLugar, type Punto } from '../dominio/mapa'
import type { Tarea } from '../dominio/tareas'
import { ICONO_URGENCIA, IconoCirculo } from '../componentes/iconos'
import { ms } from '../componentes/movimiento'

const ESTILO = 'https://tiles.openfreemap.org/styles/liberty'

const token = (nombre: string) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim()
const ESPERA_MS = 15000 // si el mapa base no llega en este tiempo, se vuelve a la lista (H-31.b)
const SIN_MAPA = () => (navigator.onLine ? 'El mapa base no cargó.' : 'Sin conexión: el mapa necesita internet.')
// Textos de los controles de MapLibre en español (accesibles por lector de pantalla).
const TEXTOS = {
  'Map.Title': 'Mapa', 'NavigationControl.ZoomIn': 'Acercar', 'NavigationControl.ZoomOut': 'Alejar',
  'NavigationControl.ResetBearing': 'Volver al norte', 'AttributionControl.ToggleAttribution': 'Mostrar u ocultar los créditos del mapa',
  'AttributionControl.MapFeedback': 'Reportar un error del mapa',
}
// Los edificios en 3D con los colores del sistema (tokens). Se repinta al cambiar de tema.
function pintarEdificios(m: MapaGL) {
  if (!m.getLayer('building-3d')) return
  const color = token('--color-superficie-alta')
  if (color) m.setPaintProperty('building-3d', 'fill-extrusion-color', color)
  const opacidad = Number.parseFloat(token('--opacidad-edificios'))
  if (Number.isFinite(opacidad)) m.setPaintProperty('building-3d', 'fill-extrusion-opacity', opacidad)
}

export interface PropsMapa3D {
  ubicaciones: Record<string, Punto>
  tareasDe: (lugar: string) => Tarea[]
  ahora: number
  ubicando: string | null
  resaltado: { lugar: string; vez: number } | null // H-41.c: el mapa vuela hasta este lugar y lo resalta (vez permite repetir)
  onElegir: (lugar: string) => void
  onUbicar: (p: Punto) => void
  onFalla: (motivo: string) => void
}

export default function Mapa3D({ ubicaciones, tareasDe, ahora, ubicando, resaltado, onElegir, onUbicar, onFalla }: PropsMapa3D) {
  const caja = useRef<HTMLDivElement>(null)
  const mapa = useRef<MapaGL | null>(null)
  const marcadores = useRef(new Map<string, maplibregl.Marker>())
  const [elementos, setElementos] = useState<Record<string, HTMLElement>>({})
  const [listo, setListo] = useState(false)
  // Las funciones cambian en cada render; el mapa las lee desde aquí para no volver a crearse.
  const ultimo = useRef({ ubicando, onUbicar, onFalla })
  ultimo.current = { ubicando, onUbicar, onFalla }

  useEffect(() => {
    if (!caja.current) return
    let cargado = false
    const m = new maplibregl.Map({
      container: caja.current, style: ESTILO, center: [CENTRO_CAMPUS.lng, CENTRO_CAMPUS.lat], zoom: 16.6, pitch: 55, bearing: -20,
      minZoom: 14, maxZoom: 19.5, maxPitch: 70,
      maxBounds: [[CENTRO_CAMPUS.lng - 0.03, CENTRO_CAMPUS.lat - 0.03], [CENTRO_CAMPUS.lng + 0.03, CENTRO_CAMPUS.lat + 0.03]],
      attributionControl: { compact: true }, cooperativeGestures: false, locale: TEXTOS,
    })
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right')
    const espera = window.setTimeout(() => { if (!cargado) ultimo.current.onFalla(SIN_MAPA()) }, ESPERA_MS)
    m.on('load', () => {
      cargado = true
      window.clearTimeout(espera)
      pintarEdificios(m)
      setListo(true)
    })
    m.on('error', (e) => {
      // Si falla el estilo base (no una tesela suelta) antes de cargar, se vuelve a la lista (H-31.b).
      const deFuente = (e as { sourceId?: string }).sourceId
      if (!cargado && !deFuente) ultimo.current.onFalla(SIN_MAPA())
      else console.warn('Mapa:', e.error?.message)
    })
    m.on('click', (e) => {
      // Un toque sobre un marcador no ubica: el marcador vive dentro del lienzo del mapa.
      const objetivo = e.originalEvent.target
      if (objetivo instanceof Element && objetivo.closest('.marcador')) return
      if (ultimo.current.ubicando) ultimo.current.onUbicar({ lat: e.lngLat.lat, lng: e.lngLat.lng })
    })
    const tema = new MutationObserver(() => { if (cargado) pintarEdificios(m) })
    tema.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] })
    mapa.current = m
    const lista = marcadores.current
    return () => { window.clearTimeout(espera); tema.disconnect(); lista.forEach((x) => x.remove()); lista.clear(); m.remove(); mapa.current = null }
  }, [])

  // Un marcador HTML por lugar ubicado; React dibuja su contenido con createPortal.
  useEffect(() => {
    const m = mapa.current
    if (!m || !listo) return
    const vistos = new Set<string>()
    const nuevos: Record<string, HTMLElement> = {}
    for (const [nombre, p] of Object.entries(ubicaciones)) {
      vistos.add(nombre)
      let mk = marcadores.current.get(nombre)
      if (!mk) {
        const el = document.createElement('div')
        el.className = 'marcador-lugar'
        // H-45.a: con rol y nombre propios, MapLibre no lo vuelve un botón «Map marker»; el control es el botón de adentro.
        el.setAttribute('role', 'group')
        el.setAttribute('aria-label', nombre)
        // La punta sobresale media altura bajo la píldora: se sube para que caiga justo en el punto.
        const punta = Number.parseFloat(token('--punta-marcador')) || 0
        mk = new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -(punta / 2 + 1)] }).setLngLat([p.lng, p.lat]).addTo(m)
        marcadores.current.set(nombre, mk)
      } else mk.setLngLat([p.lng, p.lat])
      nuevos[nombre] = mk.getElement()
    }
    for (const [nombre, mk] of marcadores.current) if (!vistos.has(nombre)) { mk.remove(); marcadores.current.delete(nombre) }
    setElementos(nuevos)
  }, [ubicaciones, listo])

  // H-41.c, H-41.d: vuela al lugar elegido en la lista, lo deja encima de los demás y le pasa el foco.
  // `vezVista` evita volver a volar al montar otra vez el mapa (al volver de la lista o tras Reintentar).
  const posiciones = useRef(ubicaciones)
  posiciones.current = ubicaciones
  const vezVista = useRef(resaltado?.vez ?? 0)
  const [marcado, setMarcado] = useState<string | null>(null)
  useEffect(() => {
    const m = mapa.current
    const p = resaltado ? posiciones.current[resaltado.lugar] : undefined
    if (!m || !listo || !resaltado || !p || resaltado.vez <= vezVista.current) return
    vezVista.current = resaltado.vez
    setMarcado(resaltado.lugar)
    caja.current?.parentElement?.scrollIntoView({ behavior: ms('--duracion-hoja') ? 'smooth' : 'auto', block: 'center' })
    const destino = { center: [p.lng, p.lat] as [number, number], zoom: 17.4 }
    if (ms('--duracion-hoja') > 0) m.easeTo({ ...destino, duration: ms('--duracion-hoja') * 2 })
    else m.jumpTo(destino) // con movimiento reducido, salta
    marcadores.current.get(resaltado.lugar)?.getElement().querySelector('button')?.focus({ preventScroll: true })
  }, [resaltado, listo])
  useEffect(() => {
    for (const [nombre, mk] of marcadores.current) {
      const el = mk.getElement()
      if (nombre !== marcado) { el.classList.remove('resaltado'); continue }
      el.classList.remove('resaltado')
      void el.offsetWidth // vuelve a empezar la animación si se pide el mismo lugar otra vez
      el.classList.add('resaltado')
    }
  }, [marcado, resaltado?.vez, elementos])
  // El resaltado se quita cuando la persona mueve el mapa o empieza a ubicar.
  useEffect(() => {
    const m = mapa.current
    if (!m || !listo) return
    const soltar = () => setMarcado(null)
    m.on('dragstart', soltar)
    return () => { m.off('dragstart', soltar) }
  }, [listo])
  useEffect(() => {
    if (!ubicando) return
    setMarcado(null)
    caja.current?.parentElement?.scrollIntoView({ block: 'center' })
  }, [ubicando])

  useEffect(() => {
    const lienzo = mapa.current?.getCanvas()
    if (lienzo) lienzo.style.cursor = ubicando ? 'crosshair' : ''
  }, [ubicando, listo])

  // Para teclado y lector de pantalla: fija el lugar en el centro de la vista (la cruz).
  const usarCentro = () => {
    const centro = mapa.current?.getCenter()
    if (centro) onUbicar({ lat: centro.lat, lng: centro.lng })
  }

  const centrar = () => {
    const m = mapa.current
    if (!m) return
    const destino = { center: [CENTRO_CAMPUS.lng, CENTRO_CAMPUS.lat] as [number, number], zoom: 16.6, pitch: 55, bearing: -20 }
    if (ms('--duracion-hoja') > 0) m.easeTo({ ...destino, duration: ms('--duracion-hoja') * 2 })
    else m.jumpTo(destino) // H-31.c: con movimiento reducido, salta
  }

  return (
    <div className={`mapa-3d ${ubicando ? 'ubicando' : ''}`}>
      <div ref={caja} className="mapa-3d-lienzo" role="region" aria-label="Mapa 3D del campus de la USFQ en Cumbayá" />
      {!listo && <p className="mapa-3d-cargando suave" role="status"><IconoCirculo tipo="cargando" /> Cargando el mapa del campus…</p>}
      {listo && <button className="boton secundario chico presionable mapa-3d-centrar" onClick={centrar}>Centrar el campus</button>}
      {listo && ubicando && (
        <>
          <span className="mapa-3d-cruz" aria-hidden="true" />
          <button className="boton primario chico presionable mapa-3d-usar-centro" onClick={usarCentro}>Usar el centro del mapa</button>
        </>
      )}
      {Object.entries(elementos).map(([nombre, el]) => {
        const r = resumenLugar(tareasDe(nombre), ahora)
        return createPortal(
          <button className={`marcador u-${r.urgencia}`} onClick={(e) => { e.stopPropagation(); if (!ubicando) onElegir(nombre) }}
            aria-label={`${nombre}. ${r.texto}${r.activas > r.cuantasUrgentes ? `, ${r.activas} tareas activas en total` : ''}. Ver tareas`}>
            <span className="marcador-nombre">{nombre}</span>
            <span className="marcador-estado" aria-hidden="true">
              <IconoCirculo tipo={ICONO_URGENCIA[r.urgencia]} />
              <span>{r.texto}{r.activas > r.cuantasUrgentes && <> <span className="marcador-activas">{`· ${r.activas} activas`}</span></>}</span>
            </span>
          </button>,
          el, nombre,
        )
      })}
    </div>
  )
}
