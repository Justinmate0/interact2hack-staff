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
| Reglas | `src/dominio/mapa.ts`: `desgloseLugar(tareas, ahora)` (cuántas por estado, con texto) y `lugaresPorUrgencia(lugares, tareasDe, ahora)`, con pruebas. Orden: primero el estado más urgente; a igual estado, el lugar cuya tarea más urgente vence antes (como el tablero, R22); luego más tareas urgentes, más activas y el nombre. `resumenLugar` devuelve `primerVence` para ese desempate. |
| Leyenda | Componente `LeyendaColores` con las ocho píldoras de los marcadores (mismos tokens): vencida, atrasada, por vencer, en ejecución, pendiente, sin asignar, todo completado y sin tareas. |
| Lugares | Componente `ListaLugares` debajo del mapa 3D; reemplaza «Sin ubicar». Tocar la fila abre la Hoja con las tareas. El botón «Ver» cambia la prop `resaltado = { lugar, vez }` de `Mapa3D`: el mapa baja hasta el marcador (con movimiento reducido salta), lo resalta y le pasa el foco. «Ubicar» sale si el lugar no tiene punto; un lugar escrito a mano en una tarea dice que no se ubica. |
| Resaltado | `Mapa3D` guarda la última `vez` que atendió, así no vuelve a volar al montarse otra vez (al volver de la lista o tras Reintentar). El resaltado se quita al arrastrar el mapa o al empezar a ubicar. Su contorno usa `--color-resaltado` (claro y oscuro, también en tema automático) y el anillo de foco gana sobre él. |
| Marcadores | `z-index` al enfocar o resaltar; nombre en hasta dos líneas y las activas en la línea del estado (no se pierden al cortar el nombre). Colores propios para «sin asignar» y «sin tareas». |
| Tablet | `@media (min-width: 641px) and (max-width: 1023px)`: detalle a pantalla completa con contenido de `--ancho-detalle` centrado. `@media (min-width: 1024px)`: fondo `--color-fondo-ventana` detrás del panel que lo cierra al tocarlo. El panel es una ventana (`role="dialog"`): el foco entra al abrir y vuelve al cerrar, Escape cierra y Tab no se sale. Dos toques seguidos no lo cierran dos veces. |

## // Verificación

1. `npm test`, `npm run build` y `npm run e2e`.
2. Capturas en 390, 768 y 1024 px del mapa (3D y lista) y del detalle.
3. Barrido de 360 a 1366 px, vertical y horizontal: sin desplazamiento horizontal ni controles menores a 44 px.
4. Revisión adversarial.

## // Resultados

Verificado el 10-dic-2026 en la nube (Chromium de Playwright).

| Prueba | Resultado |
| --- | --- |
| `npm test` | 125 pruebas pasan (4 nuevas en `mapa.test.ts`: desglose, orden por urgencia y desempate por hora). |
| `npm run build` | Compila sin errores de tipos. |
| `npm run e2e` | 14 pruebas pasan, 4 veces seguidas (56 de 56). Nuevo `e2e/mapa-tablet.spec.ts` con 6 pruebas: sesión simulada en `localStorage`, tablas simuladas con `page.route` y un mapa base vacío para no depender de internet. Cubre leyenda, orden de lugares, «Ver» con foco y resaltado, que no vuelva a volar al volver de la lista, la vista de lista, el detalle a 768 px y el cierre con el fondo y con Escape a 1024 px. Se comprobó que la prueba de «Ver» falla si se quita el arreglo. |
| Barrido de 12 tamaños | 360×740, 390×844, 430×932, 844×390, 768×1024, 820×1180, 834×1194, 1024×768, 1180×820, 1194×834, 1366×1024 y 1024×1366: sin desplazamiento horizontal ni controles menores a 44 px. |
| H-43.d | A 844×390 (celular en horizontal) la hoja «Crear tarea» se desplaza y su botón «Guardar tarea» queda visible y sin nada encima (comprobado con `elementFromPoint`). |
| Capturas | En `12-mapa-claro-y-tablet/`: `mapa-3d-390.png`, `leyenda-y-lugares-390.png`, `ver-en-el-mapa-390.png`, `mapa-3d-768.png`, `mapa-lista-768.png`, `detalle-tablet-768.png` y `detalle-tablet-1024.png`. Hechas con datos de ejemplo en local, sin entrar al Supabase real. |
| Revisión adversarial | Hecha. Se corrigieron sus hallazgos: colores de «sin asignar» y «sin tareas», vuelo repetido, desempate por hora, doble cierre, teclado del panel, foco sobre el resaltado, tema automático, estado vacío, motivo de «no se ubica» y valores literales. |

No verificado: en un iPad o celular real (solo en el navegador con el tamaño de cada equipo) y con las dos sesiones reales en el sitio publicado.
