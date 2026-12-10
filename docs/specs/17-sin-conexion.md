# Spec 17 · Seguir trabajando sin conexión

Rama: `spec/17-sin-conexion` · Backlog: `docs/backlog/E20-sin-conexion.md` · Épica E20

## // Historia

La investigación del 10-dic encontró que la queja más repetida en las apps de staff es que fallan cuando no hay señal, y que lo que le falta a esta app es «lo básico confiable». En el campus la conexión puede fallar (PRD §1). Hasta ahora, sin conexión no se podía marcar nada (R27, S-21). Esta spec deja marcar pasos y anotar sin señal, guarda esos cambios en el celular y los envía solos al volver.

## // Reglas

Cambia R27 y S-21 con el supuesto S-34, decidido por el equipo el 10-dic porque ya no hay sesiones con el cliente. «Trabajo sin conexión» sale del no-alcance. Las reglas de cada paso (R11, R12, R16, S-27) se revisan dos veces: en el celular al marcar, y en la base de datos al enviar; si el servidor no lo acepta, gana el servidor (H-58.d). Finalizar (R14, R15) y todo lo del administrador siguen necesitando conexión.

## // Decisiones técnicas

| Tema | Decisión |
| --- | --- |
| Errores | `ErrorDeRed` (en `servicio.ts`) separa «falló la red o la sesión» (se reintenta) de «el servidor dijo que no» (se descarta y se avisa). Un error sin código de la base de datos (servidor caído) cuenta como de red. |
| Cola | `src/dominio/cola.ts` (puro, con pruebas): `agregarACola(cola, cambio)` deja un solo cambio por paso y uno de observaciones por tarea (el último gana; las funciones del servidor ponen el valor, no lo alternan, así que enviar dos veces da lo mismo). `aplicarCola(tareas, cola, usuarioId)` pone los cambios pendientes encima de lo que llegó del servidor, para que al recargar no parpadee. |
| Guardado | `src/datos/cola.ts`: la cola vive en `localStorage` (`i2h-cola-<usuario>`), como el tema y la guía. Es poca información (un paso pesa unos 100 bytes) y se lee sin esperar. `enviarCola` la manda en orden con `marcar_paso` y `guardar_observaciones`; si un envío falla por red, para y espera; si el servidor lo rechaza, lo descarta y devuelve el motivo. |
| Datos sin señal | `src/datos/cache.ts`: después de cada carga buena se guarda una copia de los datos (`i2h-datos-<usuario>`). Si la carga falla y no hay datos en pantalla, se usa esa copia. Al salir se borran las dos claves. |
| App sin señal | `vite-plugin-pwa` con `generateSW`: precachea HTML, JS, CSS, fuentes e iconos. `registerType: 'autoUpdate'`. Las llamadas a Supabase y los mapas no se guardan en caché (siempre van a la red). El manifiesto sigue siendo `public/manifest.webmanifest`. |
| Pruebas e2e | `playwright.config.ts` bloquea el service worker (`serviceWorkers: 'block'`) para que `page.route` vea las llamadas; solo la prueba de la app instalada lo permite. |
| Interfaz | `AvisosSuperiores` muestra «Sin conexión · N cambios por enviar» o «Enviando N cambios…». En el detalle, sin conexión los pasos y las observaciones siguen activos y el botón de finalizar dice «Para finalizar necesitas conexión». |
| Diseño | DESIGN v1.14 §7.27 y D-71 a D-73. |

## // Pruebas

- `src/dominio/cola.test.ts`: un cambio por paso, el último gana; observaciones por tarea; `aplicarCola` marca y desmarca encima del servidor, toma la tarea al marcar el primer paso y no toca tareas de otros.
- `e2e/sin-conexion.spec.ts`: sin conexión el staff marca un paso, ve «1 cambio por enviar» y el paso queda marcado tras recargar la página; al volver la conexión se manda `marcar_paso` y el aviso desaparece; si el servidor lo rechaza sale el motivo; finalizar dice que necesita conexión.

## // Resultados

Verificado el 10-dic-2026 en la nube (Chromium de Playwright).

| Prueba | Resultado |
| --- | --- |
| `npx tsc -b` | Sin errores. |
| `npm test` | 151 pasan (8 nuevas de `cola`). |
| `npm run build` | Compila. Service worker generado (`sw.js`, 14 archivos precacheados, 1,7 MB con el mapa). `npm audit --omit=dev`: 0 vulnerabilidades. |
| `npm run e2e` | 38 pasan (5 nuevas en `e2e/sin-conexion.spec.ts`, que antes del código fallaban las 5). Incluye abrir la app sin conexión con el service worker activo. |
| Capturas | Detalle sin conexión con un cambio por enviar y el botón «Para finalizar necesitas conexión», a 390 px. |

No verificado: el modo avión en un celular real (Android e iPhone), instalar la app en la pantalla de inicio, y qué pasa si Safari borra el almacenamiento del celular después de días sin abrir la app.
