# Spec 17 · Seguir trabajando sin conexión

Rama: `spec/17-sin-conexion` · Backlog: `docs/backlog/E20-sin-conexion.md` · Épica E20

## // Historia

La investigación del 10-dic encontró que la queja más repetida en las apps de staff es que fallan cuando no hay señal, y que lo que le falta a esta app es «lo básico confiable». En el campus la conexión puede fallar (PRD §1). Hasta ahora, sin conexión no se podía marcar nada (R27, S-21). Esta spec deja marcar pasos y anotar sin señal, guarda esos cambios en el celular y los envía solos al volver.

## // Reglas

Cambia R27 y S-21 con el supuesto S-34, decidido por el equipo el 10-dic porque ya no hay sesiones con el cliente. «Trabajo sin conexión» sale del no-alcance. Las reglas de cada paso (R11, R12, R16, S-27) se revisan dos veces: en el celular al marcar, y en la base de datos al enviar; si el servidor no lo acepta, gana el servidor (H-58.d). Finalizar (R14, R15) y todo lo del administrador siguen necesitando conexión.

## // Decisiones técnicas

| Tema | Decisión |
| --- | --- |
| Errores | `fallo()` en `servicio.ts` (con pruebas) separa tres casos. Regla de nuestras funciones (`P0001` o `42501` con motivo propio, `deRegla`): se descarta y se avisa. Falla pasajera (`ErrorDeRed`: sin red, sin código, `PGRST000` a `003`, `57014`, `40001`, `40P01`, `53xxx`, `08xxx`, o «permission denied for function», que es falta de sesión): se reintenta. Cualquier otro rechazo: se reintenta hasta 3 veces y después se descarta con aviso. Un cambio de hace más de un día ya no se manda. |
| Cola | `src/dominio/cola.ts` (puro, con pruebas): `agregarACola(cola, cambio, enVuelo)` deja un solo cambio por paso y uno de observaciones por tarea (el último gana; las funciones del servidor ponen el valor, no lo alternan, así que enviar dos veces da lo mismo). Si el último vuelve al valor de antes, el cambio se anula; el que se está enviando no se toca. `aplicarCola(tareas, cola, usuarioId)` pone los cambios pendientes encima de lo que llegó del servidor, para que al recargar no parpadee; no los pone en una tarea completada ni en una que ya ejecuta otra persona. |
| Guardado | `src/datos/cola.ts`: la cola vive en `localStorage` (`i2h-cola-<usuario>`), como el tema y la guía. Es poca información (un paso pesa unos 100 bytes) y se lee sin esperar. `enviarCola` la manda en orden con `marcar_paso` y `guardar_observaciones`, con Web Locks para que dos pestañas no la manden a la vez. Se envía al abrir, al volver la red, al renovar la sesión, después de cada cambio y, mientras queden, cada vez más espaciado (5 s a 2 min) por si la señal es débil. |
| Datos sin señal | También en `src/datos/cola.ts`: después de cada carga buena del staff se guarda una copia de los datos (`i2h-datos-<usuario>`; el administrador no guarda copia, R27). Si la carga falla por red y no hay datos en pantalla, se usa esa copia; un error de regla o permiso no se tapa con la copia. Al salir o al desactivarse la cuenta se borran las dos claves. |
| Sesión sin señal | Sin red una sesión vencida no se renueva y supabase-js responde «sin sesión». Entonces se sigue con el usuario de la sesión guardada (`usuarioGuardado` en `cliente.ts`): solo copia y cola, sin llamadas. Al volver la red se renueva; si ya no sirve, se va a la bienvenida. La cola no se envía sin sesión. |
| App sin señal | `vite-plugin-pwa` con `generateSW`: precachea HTML, JS, CSS, fuentes e iconos. `registerType: 'autoUpdate'` con `injectRegister: 'auto'`, que genera `skipWaiting` y `clientsClaim`: la versión nueva entra sola. Si falta un pedazo viejo del mapa, el mapa ya tiene su respaldo (`SiFallaElMapa`). Las llamadas a Supabase y los mapas no se guardan en caché (siempre van a la red). El manifiesto sigue siendo `public/manifest.webmanifest`. |
| Pruebas e2e | `playwright.config.ts` bloquea el service worker (`serviceWorkers: 'block'`) para que `page.route` vea las llamadas; solo la prueba de la app instalada lo permite. |
| Interfaz | `AvisosSuperiores` muestra «Sin conexión · N cambios por enviar» o «Enviando N cambios…». En el detalle, sin conexión los pasos y las observaciones siguen activos y el botón de finalizar dice «Para finalizar necesitas conexión». |
| Diseño | DESIGN v1.14 §7.27 y D-71 a D-73. |

## // Pruebas

- `src/dominio/cola.test.ts`: un cambio por paso, el último gana; observaciones por tarea; `aplicarCola` marca y desmarca encima del servidor, toma la tarea al marcar el primer paso y no toca tareas de otros.
- `src/datos/servicio.test.ts`: `fallo()` separa reglas, fallas pasajeras y falta de sesión.
- `e2e/sin-conexion.spec.ts`: sin conexión el staff marca un paso, ve «1 cambio por enviar» y queda guardado en el celular; al volver la conexión se manda `marcar_paso` y el aviso desaparece; lo guardado se envía al abrir; si el servidor lo rechaza sale el motivo y el paso vuelve a como está en el servidor; con el servidor caído (503) no se pierde y se reintenta; cerrar sesión con cambios pendientes pide confirmación; finalizar dice que necesita conexión; con el service worker, la app abre sin conexión y con la sesión vencida.

## // Resultados

Verificado el 10-dic-2026 en la nube (Chromium de Playwright).

| Prueba | Resultado |
| --- | --- |
| `npx tsc -b` | Sin errores. |
| `npm test` | 159 pasan (12 de `cola` y 4 de `fallo`, nuevas). |
| `npm run build` | Compila. Service worker generado con `skipWaiting` y `clientsClaim` (14 archivos precacheados, 1,7 MB con el mapa). `npm audit --omit=dev`: 0 vulnerabilidades. |
| `npm run e2e` | 40 pasan, 7 de ellas nuevas en `e2e/sin-conexion.spec.ts`. Las primeras 5 se escribieron antes del código y fallaban; las otras 2 (servidor caído y confirmación al salir) y la parte de sesión vencida se agregaron después de la revisión adversarial. |
| Capturas | `17-sin-conexion/capturas/detalle-sin-conexion.png`: detalle a 390 px sin conexión, con un cambio por enviar y el botón «Para finalizar necesitas conexión». |

## // Revisión adversarial

Hecha con el agente `revisor-adversarial`. Bloqueaban dos cosas, y las dos se corrigieron:

- Sin red y con la sesión vencida, la app abría en el login. Ahora sigue con la cuenta guardada (H-59.d).
- Un error pasajero del servidor con código descartaba cambios buenos. Ahora `fallo()` separa reglas de fallas pasajeras.

Otras correcciones:

- La cola no se envía sin sesión. Antes iba como anónimo y se perdía todo.
- La versión nueva de la app entra sola.
- Hay reintentos con espera creciente para la señal débil.
- Cerrar sesión con cambios pendientes pide confirmación.
- Cerrar sesión sin red cierra al menos en el celular.
- Las salidas forzadas también borran la cola y la copia.
- Marcar y desmarcar el mismo paso no deja un cambio.
- Dos pestañas no envían la misma cola a la vez.
- El id del cambio se crea antes de pintarlo.
- La copia no tapa errores de regla.
- El aviso de sin conexión ya no cambia con cada toque y la cuenta va aparte.
- El aviso amarillo «atencion» salía en columna por un choque de clases con el panel «Necesita tu atención». Se arregló para toda la app.

Queda sin cambiar:

- Si un administrador quita un paso mientras el staff no tenía red, el rechazo dice «No tienes acceso a esta tarea».
- `MOTIVO_SIN_CONEXION` queda en `guia.ts`, con su prueba, aunque la pantalla ya no lo usa.

No verificado: el modo avión en un celular real (Android e iPhone), instalar la app en la pantalla de inicio, y qué pasa si Safari borra el almacenamiento después de días sin abrir la app.