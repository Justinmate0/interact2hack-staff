# Spec 10 · Inicio animado, navegación e integración continua

Rama: `spec/10-inicio-animado-y-navegacion` · Backlog: `docs/backlog/E13-inicio-animado-y-navegacion.md` · Épica E13

## // Historia

Pulido final para el 14 de diciembre: un inicio animado con la identidad del evento, una barra inferior que se comporta como la de Instagram, iconos más claros, y pruebas automáticas en cada pull request.

## // Reglas del PRD que cubre

No cambia reglas R1 a R31. Aplica DESIGN §3 principio 8 (movimiento con propósito) y §8 (movimiento reducido). Supuesto nuevo S-31: la animación de inicio es propuesta nuestra, porque el cliente no dio una referencia.

## // Criterios

H-32.a a H-32.e, H-33.a a H-33.e, H-34.a y H-34.b, H-35.a a H-35.c. Los criterios de las specs 01 a 09 deben seguir cumpliéndose.

## // Decisiones técnicas

| Tema | Decisión | Por qué |
| --- | --- | --- |
| Librería de movimiento | Motion para React (`motion`, licencia MIT), solo en el inicio y en el cambio de destino. Respeta `prefers-reduced-motion` con `MotionConfig reducedMotion="user"` y además se lee el token `--duracion-hoja` (vale 0 con movimiento reducido). | Animaciones con resortes y salida sin escribir la máquina a mano. Lo demás sigue con CSS, como ya estaba. |
| Inicio | El componente `Arranque` dibuja cinco tarjetas de aviso que caen escalonadas y se apilan, y el logo pasa de `blur` a nítido. Dura `--duracion-inicio` (1,8 s). El paso a la bienvenida espera lo que tarde más entre la sesión y la animación, pero un toque o una tecla lo adelanta. | H-32. El tiempo queda en un token. |
| Esconder la barra | Hook `useBarraOculta()` que compara el desplazamiento: baja más de 8 px → se esconde; sube → vuelve. No se esconde cerca del inicio, con el foco dentro de la barra o con movimiento reducido. Función pura `debeOcultar(antes, ahora, estado)` en `src/dominio/navegacion.ts` con pruebas. | H-33.b. La regla es pura y se prueba sin navegador. |
| Volver al inicio y recordar altura | El marco guarda `scrollY` por destino; tocar el destino activo hace `scrollTo(0)` (sin animación con movimiento reducido). | H-33.c y H-33.d. |
| Iconos | Los de la barra (Mis tareas, Historial, Perfil, Tablero, Mapa, Equipo) se redibujan con más detalle y tienen variante rellena (`relleno`). Siguen dentro del aro de 16 px. | H-34. |
| Integración continua | `.github/workflows/ci.yml`: Node 22, `npm ci`, `npm test`, `npm run build`, `npx playwright install --with-deps chromium` y `npm run e2e`. | H-35.a. Gratis en repositorios públicos. |
| Pruebas de punta a punta | `@playwright/test` fijado a 1.63.0, `e2e/*.spec.ts`, servidor `vite preview` con una URL de Supabase ficticia (`https://e2e.supabase.invalid`); `page.route` simula las respuestas de autenticación. | H-35.b: nunca toca producción ni usa contraseñas reales. |

## // Pantallas

Wireframes dibujados el 13-dic a partir de esta sección, después del código (deuda D-04): muestran la estructura, no el diseño final.

| Pantalla | Wireframe | Captura |
| --- | --- | --- |
| Inicio | `wireframes/01-inicio.svg` | `inicio-cayendo-390.png`, `inicio-final-390.png` |
| Barra inferior | `wireframes/02-barra-inferior.svg` | `barra-activa-390.png`, `barra-oculta-390.png` |

- **Inicio:** fondo negro, tarjetas que caen y se apilan, el logo que se enfoca.
- **Barra inferior:** icono relleno en el destino activo, se esconde al bajar y vuelve al subir.
- **Cambio de destino:** fundido corto.

## // Archivos

| Archivo | Qué cambia |
| --- | --- |
| `src/dominio/navegacion.ts` (+ `navegacion.test.ts`) | `debeOcultar`. |
| `src/componentes/iconos.tsx` | Iconos de destino nuevos y variante rellena. |
| `src/componentes/BarraInferior.tsx`, `src/componentes/movimiento.ts` | Icono relleno, barra que se esconde, tocar el activo. |
| `src/pantallas/Entrada.tsx`, `src/pantallas/Marco.tsx`, `src/App.tsx` | Inicio animado, salto, fundido entre destinos y altura por destino. |
| `src/styles/app.css`, `src/styles/tokens.css`, `DESIGN.md` | Estilos del inicio y de la barra; DESIGN v1.7. |
| `.github/workflows/ci.yml`, `playwright.config.ts`, `e2e/` | Integración continua y pruebas de punta a punta. |

## // Verificación

1. `npm test`, `npm run build` y `npm run e2e` en la nube.
2. El flujo de GitHub Actions corre en el pull request y queda en verde.
3. Capturas a 390 px del inicio a mitad de animación y de la barra con el icono relleno.
4. Revisión adversarial con el agente `revisor-adversarial`.

## // Resultados

Verificado el 10 de diciembre de 2026.

| Qué | Resultado |
| --- | --- |
| `npm test` | 94 pruebas pasan (6 nuevas de `debeOcultar`). |
| `npm run build` | Compila. Motion entra con `LazyMotion` (`domAnimation`); el mapa sigue en su archivo aparte. |
| `npm run e2e` | 8 pruebas pasan en local, con el reloj de la página pausado: avisos que caen y bienvenida justo al tope de 1,8 s (a 1,7 s sigue el inicio), anuncio para lectores, salto con toque y con tecla, movimiento reducido, validación de Entrar, error de credenciales con el servidor simulado, y controles de 44 px en la bienvenida y en la hoja sin desplazamiento horizontal. Prueba de mutación: si se quita el salto por toque, su prueba falla. |
| GitHub Actions | [Ejecución 48470250997](https://github.com/Justinmate0/interact2hack-staff/actions/runs/48470250997) en verde en el PR #13: Vitest, compilación y Playwright en 50 s. |
| Inicio a 390 px | `inicio-cayendo-390.png` (a 0,45 s: avisos cayendo, logo borroso) e `inicio-final-390.png` (logo nítido con la pila debajo). |
| Barra a 390 px | `barra-activa-390.png` (Mis tareas con el icono relleno) y `barra-oculta-390.png`. En un arnés local con 12 tareas: bajar 600 px la esconde, subir 80 px la muestra, volver a Mis tareas recupera la altura (1080 px) sin esconder la barra, tocar el activo sube a 0. |
| Revisión adversarial | 14 hallazgos, todos corregidos (ver el PR #13). |
| Deuda | D-20 atendida en parte: la `guardar_tarea` vieja quedó sin permiso (migración 018, comprobado en el Supabase real). |

Lo que no se verificó: H-33 (barra) no tiene prueba de punta a punta porque pide una sesión iniciada y las e2e no entran a producción; se comprobó con el arnés local y con la regla pura. No se probó en un celular físico ni con un lector de pantalla real (solo el texto que recibe).
