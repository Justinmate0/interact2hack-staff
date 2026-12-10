# Spec 13 · Pulido, carga más rápida e icono de la app

Rama: `spec/13-pulido-y-rendimiento` · Backlog: `docs/backlog/E16-pulido-y-rendimiento.md` · Épica E16

## // Historia

Justin pidió el 10-dic mejorar la app. Antes de proponer algo grande se auditó lo que ya está en `main`: axe (WCAG 2 A y AA) en todas las pestañas del staff y del administrador, en tema claro y oscuro, capturas a 390 px y el tamaño del build. Esta spec arregla lo pequeño que salió. No cambia reglas del PRD.

## // Lo que se encontró en la auditoría (10-dic, 390 px, claro y oscuro)

| Dónde | Problema |
| --- | --- |
| Detalle de la tarea (staff) | Con un paso pendiente el botón dice «Faltan 1 paso para finalizar». |
| Mapa 3D | MapLibre convierte el contenedor de cada marcador en `role="button"` con el nombre en inglés «Map marker», y adentro va nuestro botón. axe marca `nested-interactive` (grave): el lector de pantalla anuncia dos controles por lugar, uno en inglés. |
| Build | El archivo principal pesa 541 kB (160 kB comprimido) y trae juntas la pantalla del staff y la del administrador; cada perfil descarga la del otro. |
| `index.html` | No hay icono: la pestaña y el acceso en la pantalla de inicio salen genéricos. Las fuentes se piden recién cuando el CSS las encuentra. |
| Resto | Sin desplazamiento horizontal, sin otros hallazgos de axe y sin controles menores a 44 px en ninguna pestaña. |

## // Decisiones técnicas

| Tema | Decisión |
| --- | --- |
| Texto (H-44) | En `Staff.tsx`, singular y plural completos: «Falta 1 paso…» / «Faltan N pasos…». |
| Marcadores (H-45) | En `Mapa3D.tsx`, antes de `addTo` se le da al contenedor `role="group"` y `aria-label` con el nombre del lugar, así MapLibre no pone los suyos. El único control sigue siendo el botón de adentro. |
| Carga (H-46) | `preload` en `index.html` de Sora 400 y Big Shoulders 900 (las que se ven primero). Se probó separar `VistaStaff` y `VistaAdmin` con `React.lazy` y se descartó: el staff pasaba de 541 kB a 608 kB, porque el peso real es de React (620 kB de fuente), Supabase (850 kB) y Motion, compartidos por los dos perfiles. El mapa ya se carga aparte desde la spec 09. |
| Icono (H-47) | `public/iconos/`: `icono-192.png`, `icono-512.png` (con margen para Android, `purpose: any maskable`), `apple-touch-icon.png` (180) y `favicon-32.png`, dibujados con las fuentes del proyecto. `public/manifest.webmanifest` con `name` «Staff Interact2Hack», `short_name` «Staff I2H», `display: standalone`, `theme_color` y `background_color` iguales a `--color-franja`. En `index.html`: `link rel=icon`, `apple-touch-icon`, `manifest`, `apple-mobile-web-app-title` y `description`. No se agrega service worker (sin modo sin conexión: eso sería otra spec). |
| Diseño | DESIGN v1.10: §9 suma el icono de la app (D-61). |

## // Pruebas

`e2e/pulido.spec.ts` (sesión y datos simulados, como la spec 12; la sesión simulada pasa a `e2e/sesion-simulada.ts` para compartirla):

1. H-44.a: el detalle de «Armar la mesa de registro» (1 de 2 pasos) dice «Falta 1 paso para finalizar».
2. H-45.a: ningún `.marcador-lugar` tiene `role="button"` ni dice «Map marker»; dentro hay un solo botón.
3. H-47: `index.html` enlaza el manifiesto y los iconos, y todos responden 200 con su tipo; el manifiesto tiene `short_name` «Staff I2H» y los iconos de 192 y 512.

## // Verificación

1. `npm test`, `npm run build` y `npm run e2e`.
2. axe de nuevo en el mapa 3D: sin `nested-interactive`.
3. Comparar lo que descarga el staff antes y después de separar pantallas (se descartó por pesar más).
4. Revisión adversarial.

## // Resultados

Verificado el 10-dic-2026 en la nube (Chromium de Playwright).

| Prueba | Resultado |
| --- | --- |
| `npm test` | 125 pruebas pasan (no cambió el dominio). |
| `npm run build` | Compila sin errores de tipos. |
| `npm run e2e` | 17 pruebas pasan: las 14 de antes y 3 nuevas en `e2e/pulido.spec.ts`. Antes del código las nuevas fallaban. |
| Carga (H-46.a) | Descartado con medición: separar pantallas subía lo que baja el staff de 541 kB a 608 kB. |
| Medición H-46.a | `vite build` de las dos variantes: antes, `index` 541 442 bytes; separado, `index` 563 445 + `Perfil` 34 765 + `Staff` 9 699 = 607 909 bytes para el staff. |
| Revisión adversarial | Hecha: se agregó la prueba de los `preload` y que el color del manifiesto sea `--color-franja`. |
| Icono | Revisado a ojo en 512 px: monograma completo, centrado y con margen. |

No verificado: el acceso en la pantalla de inicio de un iPhone o Android real, y axe con el mapa real de OpenFreeMap (la prueba usa un mapa vacío).
