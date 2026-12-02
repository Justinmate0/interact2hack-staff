# AGENTS.md · Staff Interact2Hack

Herramienta para organizar al staff del Interact2Hack (USFQ): un administrador crea tareas con checklist, lugar y vencimiento y las asigna; el staff las ejecuta en el celular; el tablero muestra el cumplimiento. Proyecto final de Desarrollo Web 2.

## // Stack
React 19 + TypeScript + Vite · Vitest · CSS propio con variables (`src/styles/tokens.css`), sin librería de estilos · fuentes locales en `public/fuentes/`. Datos de ejemplo en `localStorage` (sin servidor todavía; ver `docs/deuda-tecnica.md`). Base de datos prevista: Supabase (diseño en `supabase/schema.sql`).

## // Comandos
- `npm run dev` levanta la app · `npm test` corre Vitest · `npm run build` revisa tipos y compila.
- `npm run formato` aplica Prettier a los archivos que le pases.

## // Regla de oro
- Ninguna funcionalidad sin spec. Antes de escribir código debe existir su historia en `docs/backlog/` y su spec en `docs/specs/`. Si falta, detente y avisa.
- Orden de cambio: PRD → backlog → spec → tests → código → verificación. Una corrección también va de arriba hacia abajo.
- Una rama `spec/NN-slug` y un pull request por spec. Nada se une a `main` sin revisión adversarial (agente `revisor-adversarial`) y revisión humana.
- Commits pequeños, uno por paso, con el id de la spec (`feat(02): …`).

## // Diseño
- Para cualquier tarea visual, lee `DESIGN.md` **antes de escribir código**. Los valores salen de los tokens; no escribas colores, fuentes ni tamaños literales fuera de `src/styles/tokens.css`.
- Estados siempre con icono y texto, nunca solo color. Controles táctiles de 44 px o más. Mobile first (390 px).

## // Reglas del producto
- El PRD (`docs/prd/PRD.md`) manda: reglas R1 a R29 y supuestos S-xx. No decidas los puntos abiertos; se preguntan al cliente.
- Lo que dijo el cliente está en `docs/cliente/`. Si algo choca con el PRD, se anota ahí y se decide con el cliente, no se inventa.

## // Arquitectura
- `src/dominio/`: reglas de negocio en funciones puras, sin red ni almacenamiento. Cada regla cita su R-xx y tiene pruebas en `*.test.ts`.
- `src/datos/`: único lugar que lee y escribe datos (hoy `localStorage`).
- `src/pantallas/` y `src/componentes/`: interfaz. No llevan reglas de negocio.

## // Seguridad
- Secretos solo en `.env.local` (ignorado por git). Nunca leas, muestres ni subas ese archivo.
- En el frontend solo van la URL y la clave pública (anon/publishable) de Supabase. Nunca la `service_role`.
- Las reglas de quién ve y modifica qué se definen en la base de datos con RLS, no solo en la interfaz. Toda tabla nueva lleva RLS.

## // Convenciones
- TypeScript sin `any`. camelCase en TS, snake_case en la base de datos. Nombres y textos de la interfaz en español.
- Markdown con secciones `## // Título`, sin emojis.

## // Documentos
`docs/prd/` · `docs/backlog/` · `docs/specs/` · `docs/cliente/` · `docs/diseno/` · `docs/deuda-tecnica.md`.
