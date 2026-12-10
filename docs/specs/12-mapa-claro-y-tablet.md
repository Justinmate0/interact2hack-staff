# Spec 12 · Mapa más claro y todo cómodo en tablet y celular

Rama: `spec/12-mapa-claro-y-tablet` · Backlog: `docs/backlog/E15-mapa-claro-y-tablet.md` · Épica E15

## // Historia

Justin pidió el 9-dic que el mapa se entienda más fácil, con la misma estética, y que la app se vea bien en iPad, tablet y celular. No cambia reglas del PRD: el mapa sigue siendo la idea S-30 (dónde están las tareas, no las personas).

## // Lo que se encontró en la auditoría (390, 768, 820, 1024, 1180 px)

| Dónde | Problema |
| --- | --- |
| Mapa 3D | Los colores de los marcadores no se explican en ningún lado; los marcadores cercanos se tapan y el nombre largo se corta («Teatro Calderón de …»). No hay forma de ir a un lugar sin buscarlo en el mapa. |
| Mapa, «Lista» | Los estados son solo número e icono («⊗2 ◐2»); el borde rojo solo marca vencidas; la leyenda quedó en columna porque la hoja de estados de la spec 11 usa la misma clase. Dos avisos de «idea nuestra» repetidos. |
| Tablet vertical | El detalle de la tarea mide 640 px y deja ver la lista y el encabezado de atrás a los lados. |
| Tablet horizontal | El panel del detalle tapa media lista sin oscurecerla, y tocar afuera no hace nada. |

## // Decisiones técnicas

| Tema | Decisión |
| --- | --- |
| Reglas | `src/dominio/mapa.ts`: `desgloseLugar(tareas, ahora)` (cuántas por estado, con texto) y `lugaresPorUrgencia(lugares, tareasDe, ahora)` (orden R22), con pruebas. |
| Leyenda | Componente `LeyendaColores` con las píldoras de los marcadores (mismos tokens). |
| Lugares | Componente `ListaLugares` debajo del mapa 3D; reemplaza «Sin ubicar». Tocar un lugar ubicado llama a `volarA(nombre)` del mapa (con movimiento reducido salta) y abre la Hoja. |
| Marcadores | `z-index` al enfocar o resaltar; nombre en hasta dos líneas. |
| Tablet | `@media (min-width: 641px) and (max-width: 1023px)`: detalle a pantalla completa con contenido de `--ancho-detalle` centrado. `@media (min-width: 1024px)`: fondo `--color-fondo-ventana` detrás del panel que lo cierra al tocarlo. |

## // Verificación

1. `npm test`, `npm run build` y `npm run e2e`.
2. Capturas en 390, 768 y 1024 px del mapa (3D y lista) y del detalle.
3. Barrido de 360 a 1366 px, vertical y horizontal: sin desplazamiento horizontal ni controles menores a 44 px.
4. Revisión adversarial.

## // Resultados

Pendiente.
