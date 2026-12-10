// Spec 09: mapa 3D del campus con MapLibre y el estilo «Liberty» de OpenFreeMap (gratis, sin clave).
// Se carga con React.lazy: MapLibre solo se descarga al abrir esta vista (H-31.d).
// No usa GPS ni muestra personas (H-29.e): solo los lugares que ubicó un administrador.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import maplibregl, { type Map as MapaGL } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { CENTRO_CAMPUS, resumenLugar, type Punto, type Urgencia } from '../dominio/mapa'
import type { Tarea } from '../dominio/tareas'
import { IconoCirculo, type Icono } from '../componentes/iconos'
import { ms } from '../componentes/movimiento'

const ESTILO = 'https://tiles.openfreemap.org/styles/liberty'
const ICONO: Record<Urgencia, Icono> = {
  vencida: 'vencida', atrasada: 'atrasada', porVencer: 'porVencer', enEjecucion: 'enEjecucion',
  pendiente: 'pendiente', noAsignado: 'noAsignado', completadas: 'completada', sinTareas: 'noAsignado',
}

const token = (nombre: string) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim()

export interface PropsMapa3D {
  ubicaciones: Record<string, Punto>
  tareasDe: (lugar: string) => Tarea[]
  ahora: number
  ubicando: string | null
  onElegir: (lugar: string) => void
  onUbicar: (p: Punto) => void
  onFalla: (motivo: string) => void
}

export default function Mapa3D({ ubicaciones, tareasDe, ahora, ubicando, onElegir, onUbicar, onFalla }: PropsMapa3D) {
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
      attributionControl: { compact: true }, cooperativeGestures: false,
    })
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right')
    m.on('load', () => {
      cargado = true
      // Los edificios con los colores del sistema (tokens), para que el mapa se sienta de la app.
      if (m.getLayer('building-3d')) {
        m.setPaintProperty('building-3d', 'fill-extrusion-color', token('--color-superficie-alta') || '#EDE8F7')
        m.setPaintProperty('building-3d', 'fill-extrusion-opacity', 0.9)
      }
      setListo(true)
    })
    m.on('error', (e) => {
      // Antes de cargar, un error significa que el mapa base no llegó: se vuelve a la lista (H-31.b).
      if (!cargado) ultimo.current.onFalla(navigator.onLine ? 'El mapa base no cargó.' : 'Sin conexión: el mapa necesita internet.')
      else console.warn('Mapa:', e.error?.message)
    })
    m.on('click', (e) => {
      if (ultimo.current.ubicando) ultimo.current.onUbicar({ lat: e.lngLat.lat, lng: e.lngLat.lng })
    })
    mapa.current = m
    const lista = marcadores.current
    return () => { lista.forEach((x) => x.remove()); lista.clear(); m.remove(); mapa.current = null }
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
        mk = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lng, p.lat]).addTo(m)
        marcadores.current.set(nombre, mk)
      } else mk.setLngLat([p.lng, p.lat])
      nuevos[nombre] = mk.getElement()
    }
    for (const [nombre, mk] of marcadores.current) if (!vistos.has(nombre)) { mk.remove(); marcadores.current.delete(nombre) }
    setElementos(nuevos)
  }, [ubicaciones, listo])

  useEffect(() => {
    const lienzo = mapa.current?.getCanvas()
    if (lienzo) lienzo.style.cursor = ubicando ? 'crosshair' : ''
  }, [ubicando, listo])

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
      {Object.entries(elementos).map(([nombre, el]) => {
        const r = resumenLugar(tareasDe(nombre), ahora)
        return createPortal(
          <button className={`marcador u-${r.urgencia}`} onClick={(e) => { e.stopPropagation(); if (!ubicando) onElegir(nombre) }}
            aria-label={`${nombre}: ${r.activas} ${r.activas === 1 ? 'tarea activa' : 'tareas activas'}, ${r.texto}. Ver tareas`}>
            <span className="marcador-nombre">{nombre}</span>
            <span className="marcador-estado" aria-hidden="true">
              <IconoCirculo tipo={ICONO[r.urgencia]} />{r.texto}
            </span>
          </button>,
          el, nombre,
        )
      })}
    </div>
  )
}
