# Spec 14 · Rediseño tipo ClickUp, más simple: filtros por estado y recorrido guiado

Rama: `spec/14-rediseno-clickup` · Backlog: `docs/backlog/E17-rediseno-y-recorrido.md` · Épica E17

## // Historia

El 10-dic Justin dijo que ya no hay más sesiones con el cliente: decidimos nosotros, desde lo que el cliente ya recomendó. Pidió nivel profesional, con ClickUp como referencia pero sin lo que lo hace confuso, la misma paleta y tipografía, sin marcas «Por confirmar», filtros por estado tocables con color y un recorrido que oscurece la pantalla y alumbra cada parte.

## // Investigación (10-dic-2026)

| De ClickUp y similares | Cómo se aplica |
| --- | --- |
| Estados con color propio y lista agrupada por estado. | Tarjetas de estado con color, icono y número; las tareas se agrupan por estado. |
| Quejas más repetidas de su app móvil: demasiados toques, no saber dónde está uno, pantallas recargadas y «My Tasks» poco útil (feedback.clickup.com). | Un toque filtra, sin desplegables; «Mostrar todas» siempre a mano. |
| Recorridos con foco (coach marks): pocos pasos, que se puedan saltar y repetir, uno por pantalla (Appcues, saasui.design). | Recorrido de cinco pasos por perfil, «Saltar» siempre visible, se repite desde Ayuda. |

Fuentes: feedback.clickup.com/new-mobile-app (varias entradas), appcues.com/blog/mobile-onboarding, saasui.design/blog/saas-product-tour-coachmarks-ux-patterns.

## // Decisiones técnicas

| Tema | Decisión |
| --- | --- |
| H-48 | Se borra el componente `PorConfirmar` y su clase; los textos pierden los códigos. Los supuestos siguen documentados en el PRD. |
| H-49 | `FiltroEstados` en `Admin.tsx` reemplaza los `Plegable` del tablero. Estado `filtro: Grupo | 'todas'`. Clases `filtro-estado g-<grupo>` con el color del estado desde los tokens. |
| H-50 | Los chips del staff suman `IconoCirculo` del estado y la clase `chip-<filtro>` con borde del color. |
| H-51 | Componente `Recorrido` (`src/componentes/Recorrido.tsx`): capa fija, recorte con `box-shadow` del tamaño del objetivo (`data-recorrido="…"`), tarjeta arriba o abajo según espacio. Reemplaza a la guía en hoja de la spec 11 (misma preferencia `i2h-guia-<perfil>`). |
| Diseño | DESIGN v1.11 §7.24 y D-62 a D-64. |

## // Pruebas

`e2e/rediseno.spec.ts`: sin «Por confirmar» en ninguna pestaña; tocar «Pendientes» deja solo pendientes y «Mostrar todas» vuelve; recorrido de primera vez con Siguiente, Saltar, Escape y que no vuelva a salir.

## // Resultados

Verificado el 10-dic-2026 en la nube (Chromium de Playwright, 390 px y 1024 px).

| Prueba | Resultado |
| --- | --- |
| `npm test` | 125 pasan. |
| `npm run build` | Compila sin errores. |
| `npm run e2e` | 22 pasan (5 nuevas en `e2e/rediseno.spec.ts`; antes del código fallaban). |
| Capturas | En `14-rediseno-y-recorrido/capturas/`: recorrido del staff (pasos 1 y 2), del admin (paso 2), tablero filtrado por «Vencidas» y chips del staff. |

No verificado: celular o iPad real; recorrido con lector de pantalla real.
