## // Staff Interact2Hack

[![CI](https://github.com/Justinmate0/interact2hack-staff/actions/workflows/ci.yml/badge.svg)](https://github.com/Justinmate0/interact2hack-staff/actions/workflows/ci.yml)

Herramienta del staff del Interact2Hack (USFQ), pensada primero para celular y con versión de escritorio. Los datos viven en Supabase (Auth, PostgreSQL con RLS y Realtime): dos dispositivos ven lo mismo en vivo. Proyecto final de Desarrollo Web 2.

## // Integrantes

- Justin Peñafiel (USFQ). El equipo es de una persona, así que todo el historial es suyo y de la IA que lo ayudó (ver «Qué se hizo con IA»).

## // Dirección publicada

https://interact2hack-staff.vercel.app (Vercel, despliega `main`). Abre sin cuenta de Vercel. Las credenciales de los usuarios de prueba (1 administrador y 1 de staff) se entregan en D2L, no están en el repositorio. La app también corre local, con los comandos de abajo.

## // Cómo correrlo

```
npm install
npm run dev
npm test
npm run e2e
```

`npm run e2e` corre las pruebas de punta a punta con Playwright a 390 px. Compila la app con una URL de Supabase ficticia y simula las respuestas del servidor, así que nunca toca la base real. La primera vez en una compu nueva hace falta `npx playwright install chromium`. GitHub Actions corre `npm test`, `npm run build` y `npm run e2e` en cada pull request (`.github/workflows/ci.yml`).

Para verlo en el celular (misma red wifi que la compu): `npm run dev -- --host` y abre en el celular la dirección «Network» que muestra la terminal.

## // Cuentas de ejemplo

Son las cuentas de los datos de ejemplo del evento. Las de revisión del docente son otras y van en D2L.

| Cuenta | Correo |
| --- | --- |
| Administrador master | master@usfq.edu.ec |
| Carla Ruiz (admin) | carla.ruiz@usfq.edu.ec |
| Ana Torres (staff) | ana.torres@estud.usfq.edu.ec |
| Luis Vega (staff) | luis.vega@estud.usfq.edu.ec |
| Mía Salazar (staff, solo tardes) | mia.salazar@estud.usfq.edu.ec |
| Pablo Mena (staff, viernes a domingo) | pablo.mena@estud.usfq.edu.ec |

Las contraseñas de ejemplo no están en el repositorio: se entregan aparte. No hay botones que llenen las cuentas. «Reiniciar datos de ejemplo» (en Perfil) solo aparece con `VITE_MODO_DEMO=1`.

## // Qué incluye

- Inicio animado (spec 10): avisos de tareas que caen detrás del logo. Se salta con un toque y con «reducir movimiento» es un logo quieto.
- Inicio de sesión con correo y contraseña, sin registro (las cuentas las crea un administrador), «Mostrar contraseña» y «¿Olvidaste tu contraseña?».
- Staff: Mis tareas con filtros, detalle que entra desde la derecha, pasos, observaciones, finalizar con confirmación, Historial y Perfil (tema, su disponibilidad y cambiar su contraseña).
- Administrador:
  - Tablero con indicadores y grupos plegables. Cada tarjeta abre el detalle con pasos, observaciones del staff, editar y eliminar, respetando los bloqueos (en ejecución, completada).
  - Crear y editar tareas: solo aparece el staff disponible a la hora en que vence (R5), aviso de choque de hora (R29) y «Cambiar fecha o reasignar» para las vencidas.
  - R13: mientras un administrador edita, los demás ven «En edición por [nombre]» y no pueden editar. Se prueba con dos pestañas del mismo navegador, cada una con un administrador distinto.
  - Equipo: crear usuarios (perfil, datos, contraseña inicial con «Generar», cómo se entregan las credenciales y disponibilidad por día), editarlos, cambiarles la contraseña, desactivarlos y reactivarlos (nunca se borran). El master y uno mismo no se pueden desactivar. «Disponibles ese día» muestra quién está cada fecha.
  - Tareas atrasadas (las termina quien las empezó) y reabrir una completada con fecha nueva y aclaración (spec 07).
  - Mapa 3D del campus (spec 09, idea nuestra, por confirmar con el cliente): MapLibre con los edificios de OpenStreetMap, un marcador por lugar con el estado más urgente en vivo, y ubicar lugares tocando el mapa. Si no hay WebGL o internet, vuelve a la lista. No muestra a personas ni usa GPS.
- Perfil: cada persona cambia su nombre y su foto (spec 08).
- Orientación (spec 11): el staff ve arriba la tarjeta «Ahora» con la tarea que le toca y cuántos pasos faltan; el administrador ve «Necesita tu atención» con qué hacer en cada caso. Los avisos de por vencer se resumen en uno solo, el paso que sigue lleva «Sigue», el botón «Ayuda» explica cada estado y una guía de tres pasos sale la primera vez (se reabre desde Perfil).
- Barra inferior tipo Instagram (spec 10): icono relleno en el destino activo, se esconde al bajar y vuelve al subir, y tocar el destino activo sube al inicio.
- Escritorio (1024 px o más): la barra se vuelve menú lateral, las tarjetas van en rejilla, el detalle del staff sale como panel a la derecha y las hojas como ventana centrada.
- Recorrido guiado de primera vez, tablero con tarjetas por estado, ficha de cada lugar con «Cómo llegar», prioridad, buscador y «Mi día» (specs 13 a 16).
- Trabajo sin conexión: el staff marca pasos y anota sin señal, se envía al volver, y la app se instala y abre sin conexión (spec 17).
- Reportar un problema: el staff avisa al administrador, que lo marca «Visto» (spec 18).
- Tema claro y oscuro, y con «reducir movimiento» del sistema nada se desliza ni gira.
- Reglas en `src/dominio/` con 171 pruebas (Vitest) y 44 pruebas de punta a punta (Playwright), comprobadas el 13-dic.

## // Qué no incluye

- Envío de correos propios: el correo de recuperar contraseña lo manda Supabase Auth; el de credenciales (R4) todavía no se envía (deuda D-03).
- Evidencia al completar una tarea (R28).
- Puntos que el cliente no llegó a decidir (S-26 a S-32 del PRD): el equipo los resolvió con el supuesto escrito en el PRD y quedan anotados en `docs/cliente/demo-2-dic.md`. No hubo más sesiones con el cliente.

## // Cómo se construyó y dónde está cada cosa

| Qué | Dónde |
| --- | --- |
| Reglas para el agente y el equipo | `AGENTS.md` (y `CLAUDE.md`, que solo dice `@AGENTS.md`) |
| Sistema de diseño | `DESIGN.md` y `docs/diseno/brand-board.html` |
| Skill, agente revisor y hooks | `.claude/` (skill `/siguiente-spec`, agente `revisor-adversarial`, hooks de formato y de revisión) |
| PRD | `docs/prd/PRD.md` |
| Historias con DADO / CUANDO / ENTONCES | `docs/backlog/` |
| Specs, wireframes, capturas y comparaciones | `docs/specs/` |
| Lo que dijo el cliente | `docs/cliente/` (la demo del 2 de diciembre en `demo-2-dic.md`) |
| Atajos y su prioridad | `docs/deuda-tecnica.md` |
| Base de datos con RLS | `supabase/schema.sql` (estado final), `supabase/migraciones/` (009 en adelante) y `supabase/pruebas/` |
| Integración continua y pruebas de punta a punta | `.github/workflows/ci.yml`, `playwright.config.ts` y `e2e/` |

## // Qué se hizo con IA y qué se verificó

La IA (Claude) escribió el prototipo, el PRD, el DESIGN.md, las specs, los wireframes, el esquema de base de datos y este README, a partir de lo que dijo el cliente y de las instrucciones de Justin Peñafiel. Lo comprobado de verdad: el 2 de diciembre, `npm test`, `npm run build`, un recorrido con Playwright a 390 px por cada spec con sus capturas y las pruebas de RLS en un PostgreSQL local. Del 9 al 11 de diciembre (specs 05 a 18), las pruebas de cada migración en el Supabase real (`supabase/pruebas/spec-*.sql`), las pruebas de dominio y de punta a punta y las capturas de cada spec. Lo que no se comprobó está en el apartado «Resultados» de cada spec y en `docs/deuda-tecnica.md`. La revisión humana de cada pull request es de Justin.

## // Seguridad

- El frontend usa solo la URL y la clave pública de Supabase; la clave secreta vive únicamente en la función de servidor `admin-usuarios`.
- `.env.local` está en `.gitignore`.
- Las reglas de quién ve y modifica qué están escritas como RLS en `supabase/schema.sql` y probadas en el Supabase real con `supabase/pruebas/rls-supabase.sql` (ver `supabase/pruebas/LEEME.md`).

## // Fuentes

Sora y Big Shoulders Display están en `public/fuentes/` (licencia OFL), sin Google Fonts.
