# Deuda técnica

Atajos que se tomaron para llegar a la presentación del 2 de diciembre de 2026, con su prioridad. Alta = se resuelve antes de la presentación final del 14 de diciembre. Media = se resuelve si hay tiempo o si el cliente lo pide. Baja = puede esperar.

## // Tabla

| Id | Atajo | Riesgo | Prioridad | Cómo se resuelve |
| --- | --- | --- | --- | --- |
| D-01 | **Sin servidor ni base de datos.** Los datos viven en `localStorage` de cada navegador. Los roles (administrador o staff) los hace cumplir solo la interfaz. | Dos celulares no comparten datos, así que R11 y R16 no se pueden mostrar entre dispositivos. Quien abre las herramientas del navegador puede volverse administrador (R2, R24). | Alta | Conectar a Supabase con `supabase/schema.sql`. Las políticas RLS ya están escritas y probadas en un PostgreSQL local (`supabase/pruebas/rls.sql`), **no** en Supabase real ni con Supabase Auth. |
| D-02 | Contraseñas en texto plano en `localStorage` y cuentas de ejemplo visibles en la pantalla de acceso. | Cualquiera las lee. Son datos de ejemplo, no cuentas reales. | Alta | Supabase Auth guarda contraseñas con hash. Quitar los botones de cuentas de ejemplo en la versión real. |
| D-03 | Los correos de credenciales (R4) y de recuperar contraseña se simulan con un mensaje. | Nadie recibe nada. | Media | Supabase Auth manda el correo de recuperación. El de credenciales necesita una función de servidor con la clave secreta, que nunca va al frontend. |
| D-04 | **Las specs, el backlog y los wireframes se escribieron después del código.** El prototipo se hizo el 30 de noviembre y el 1 de diciembre; las specs el 2 de diciembre. No hubo rama ni pull request por spec durante la construcción. | El historial no muestra el flujo PRD → spec → código. El trabajo de este repositorio es de un solo integrante (el equipo es de uno). | Alta (proceso) | Desde la presentación final, cada spec nueva se escribe antes del código, con su rama `spec/NN-slug` y su pull request. |
| D-05 | Los pedidos del cliente del 2 de diciembre no están implementados (C-01 a C-10 en `docs/cliente/demo-2-dic.md`). Cuatro chocan con el PRD (C-02, C-06, C-07, C-08). | La app sigue haciendo lo que el PRD decía, que ya no es lo que el cliente quiere. | Alta | Pasarlos al PRD como decisiones confirmadas, luego historias y specs nuevas. |
| D-06 | Verificación de pantallas hecha con un script de Playwright que no está en el repositorio, y sin pruebas automáticas de interfaz. Solo las reglas de `src/dominio/` tienen pruebas en el repositorio. | Un cambio de pantalla puede romper algo sin que nada falle. | Media | Agregar Playwright como dependencia de desarrollo y guardar el script en el repositorio. |
| D-07 | Criterios solo verificados por prueba unitaria, no en pantalla: H-02.b, H-02.e, H-03.a a H-03.c, H-06.b, H-06.c, H-07.f, H-08.c a H-08.e, H-11.b, H-11.f, H-12.a, H-13.d, H-13.f. | La regla existe en el dominio pero la pantalla podría no usarla bien. | Media | Recorrerlos en pantalla y anotarlos en cada spec. |
| D-08 | El candado de edición de R13 se toma sin comprobar si otro administrador ya lo tiene, y se libera solo con `pagehide`. Los ids de tarea son `t` + `Date.now()`. | Con varios dispositivos habría candados rotos o ids repetidos. | Media | Lo resuelve la base de datos (id uuid y candado dentro de la política). |
| D-09 | Las horas se comparan con el reloj y la zona horaria del navegador (disponibilidad por día y hora, vencimientos). | Un celular con la hora mal daría estados mal. | Media | Comparar contra la hora del servidor. |
| D-10 | El mapa de zonas es un plano esquemático de bloques, no un mapa real. | El cliente sugirió probar un mapa del campus en 2D o 3D. | Media | Decidir con el cliente (pregunta abierta en `demo-2-dic.md`). |
| D-11 | Los hooks (`.claude/hooks/`) se probaron ejecutando los scripts a mano con entradas de ejemplo, y la skill `/siguiente-spec` no se ha corrido de punta a punta. | Podrían fallar dentro de Claude Code de una manera que no vi. | Media | Usarlos en la primera spec nueva y corregir lo que falle. |
| D-12 | No se construyó R28 (evidencia opcional al completar) ni el modo demo ni el registro de auditoría (Could). | Ninguno, el cliente no los pidió como prioridad. | Baja | Después de lo demás. |
| D-13 | La app está publicada en Vercel desde `main`, pero con la protección de Vercel activa: solo abre quien inicia sesión en Vercel con una cuenta del equipo. | El cliente y el docente no pueden abrirla sin cuenta. | Alta | En Vercel, Settings → Deployment Protection → apagar «Vercel Authentication». Lo hace Justin. |
| D-14 | Tablero y listas probados con 7 tareas y 6 cuentas de ejemplo. | No se vio el estado vacío ni el rendimiento con más datos. El cliente dijo que serán unas 10 personas como máximo. | Baja | Probar con unas 30 tareas. |

## // Lo que no es deuda

- Fuentes locales en `public/fuentes/` (sin Google Fonts) y tokens en `src/styles/tokens.css`.
- `.env.local` está en `.gitignore` y el frontend no usa Supabase todavía, así que no hay claves en el código. Nunca se usará la `service_role` en el frontend.
