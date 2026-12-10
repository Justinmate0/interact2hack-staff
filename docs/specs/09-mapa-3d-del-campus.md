# Spec 09 · Mapa 3D del campus

Rama: `spec/09-mapa-3d-del-campus` · Backlog: `docs/backlog/E12-mapa-3d-del-campus.md` · Épica E12 (Could, idea nuestra)

## // Historia

Como administrador quiero ver el evento sobre el campus real en 3D, con cada lugar en su sitio y el estado de sus tareas en vivo, para saber de un vistazo dónde hay problemas. Es la idea nuestra del PRD §8, ahora sobre un mapa de verdad; sigue por confirmar con el cliente (S-30).

## // Reglas del PRD que cubre

PRD §8 «Idea nuestra» y S-30. Usa R8 (lugares), R9 (estados), R22 (lo urgente primero) y H-17 (tiempo real). No cambia ninguna regla R1 a R31.

## // Criterios

H-29.a a H-29.e, H-30.a a H-30.e y H-31.a a H-31.d. Los criterios de las specs 01 a 08 deben seguir cumpliéndose.

## // Decisiones técnicas

| Tema | Decisión | Por qué |
| --- | --- | --- |
| Motor del mapa | MapLibre GL JS (licencia BSD) con el estilo «Liberty» de OpenFreeMap, que ya trae la capa `building-3d` con la altura de los edificios de OpenStreetMap. | Gratis, sin clave ni cuenta, y con los edificios del campus. Google Maps o Mapbox piden tarjeta o clave. |
| Datos de lugares | Columnas `lat` y `lng` en `lugares` (nulas = sin ubicar). Función `ubicar_lugar(p_lugar, p_lat, p_lng)` solo para administradores, que rechaza puntos a más de 1,5 km del centro del campus; con `null` lo quita del mapa. | La posición es de todos los administradores y se ve en vivo; la regla vive en la base de datos (H-19). |
| Posiciones iniciales | Casa Blanca (-0,19677; -78,43511) y Teatro Calderón de la Barca (-0,19599; -78,43607), tomadas de los puntos «Teatro Casa Blanca» y «Teatro Calderón de la Barca» de OpenStreetMap (teselas de OpenFreeMap del 22-nov-2026). Los demás empiezan sin ubicar. | No se inventan posiciones (S-30). |
| Centro del campus | -0,19688; -78,43592: el punto «Universidad San Francisco de Quito» de OpenStreetMap. | Mismo origen. |
| Estado de cada lugar | Función pura `resumenLugar(tareas, ahora)` en `src/dominio/mapa.ts`: activas, el estado más urgente (vencida, atrasada, por vencer, en ejecución, pendiente, sin asignar) y el texto («1 vencida»). `dentroDelCampus(lat, lng)` con la distancia de Haversine. | Las reglas quedan en el dominio con pruebas; la pantalla solo dibuja. |
| Marcadores | Marcadores HTML de MapLibre; React dibuja su contenido con `createPortal`, así son botones reales con texto, foco y `aria-label`. | Accesibles y con los mismos estilos que el resto. |
| Carga | `React.lazy` sobre el componente del mapa: MapLibre se descarga solo al abrir la vista 3D. | La app sigue cargando rápido en el celular. |
| Sin WebGL o sin mapa base | Se detecta WebGL antes de cargar y se escucha el error de carga del estilo; en los dos casos se vuelve a la lista con un aviso. | H-31.b: el administrador nunca se queda sin información. |
| Migración | `016_mapa_lugares.sql`: columnas, función, permisos y las dos posiciones iniciales. Sin `drop`. | AGENTS.md. |

## // Pantallas

- **Mapa:** segmentos «Mapa 3D» y «Lista» arriba. En 3D: el mapa ocupa el ancho, inclinado 55°, con controles de zoom y brújula, y la atribución de OpenStreetMap y OpenFreeMap. Debajo, «Sin ubicar en el mapa» con un botón «Ubicar» por lugar. En modo ubicar, una franja arriba del mapa dice «Toca el mapa donde está «X»» con «Cancelar».
- **Hoja del lugar:** la misma de la lista, más «Mover» y «Quitar del mapa».

## // Archivos

| Archivo | Qué cambia |
| --- | --- |
| `src/dominio/mapa.ts` (+ `mapa.test.ts`) | `resumenLugar`, `dentroDelCampus`, `CENTRO_CAMPUS`. |
| `src/datos/servicio.ts`, `src/datos/mapeo.ts` | `Datos.ubicaciones`; `ubicarLugar`. |
| `src/pantallas/Mapa.tsx`, `src/pantallas/Mapa3D.tsx` | Selector, mapa 3D, ubicar y lista de sin ubicar. |
| `src/styles/app.css`, `DESIGN.md` | Marcadores, franja de ubicar, §7.19 del mapa. |
| `supabase/migraciones/016_*.sql`, `supabase/schema.sql`, `supabase/pruebas/spec-09.sql` | Migración, estado final y pruebas en el Supabase real. |
| `package.json` | Dependencia `maplibre-gl`. |

## // Verificación

1. `npm test` y `npm run build` (el mapa queda en un archivo aparte).
2. Base de datos real: un administrador ubica un lugar dentro del campus; fuera del campus se rechaza; el staff no puede.
3. Captura del mapa 3D a 390 px con un navegador sin cabeza contra las teselas reales.
4. Revisión adversarial con el agente `revisor-adversarial`.

## // Resultados

Pendiente.

## // Pendientes

- Preguntar al cliente el 14 de diciembre si quiere el mapa (idea nuestra) y la lista oficial de lugares con sus posiciones (S-30).
