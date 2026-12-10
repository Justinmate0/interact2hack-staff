# Deuda técnica

Atajos que se tomaron para llegar a la presentación del 2 de diciembre de 2026, con su prioridad. Alta = se resuelve antes de la presentación final del 14 de diciembre. Media = se resuelve si hay tiempo o si el cliente lo pide. Baja = puede esperar.

## // Tabla

| Id | Atajo | Riesgo | Prioridad | Cómo se resuelve |
| --- | --- | --- | --- | --- |
| D-01 | ~~Sin servidor ni base de datos.~~ **Cerrada en la spec 05**: datos y reglas en Supabase con RLS, probadas en el Supabase real con `supabase/pruebas/rls-supabase.sql`. | Queda sin probar desde un navegador contra Supabase real (ver spec 05). | Cerrada | — |
| D-02 | ~~Contraseñas en texto plano y cuentas de ejemplo visibles.~~ **Cerrada en la spec 05**: Supabase Auth guarda hash y se quitaron los botones de cuentas. | — | Cerrada | — |
| D-03 | El correo de credenciales (R4) no se envía; el de recuperar contraseña lo manda Supabase Auth y necesita Site URL y Redirect URLs bien puestos. | Quien crea un usuario debe entregarle la contraseña a mano. | Media | Enviar el correo desde la función `admin-usuarios` con un servicio de correo gratuito. |
| D-04 | **Las specs, el backlog y los wireframes se escribieron después del código.** El prototipo se hizo el 30 de noviembre y el 1 de diciembre; las specs el 2 de diciembre. No hubo rama ni pull request por spec durante la construcción. | El historial no muestra el flujo PRD → spec → código. El trabajo de este repositorio es de un solo integrante (el equipo es de uno). | Alta (proceso) | Desde la presentación final, cada spec nueva se escribe antes del código, con su rama `spec/NN-slug` y su pull request. |
| D-05 | Los pedidos del cliente del 2 de diciembre no están implementados (C-01 a C-10 en `docs/cliente/demo-2-dic.md`). Cuatro chocan con el PRD (C-02, C-06, C-07, C-08). | La app sigue haciendo lo que el PRD decía, que ya no es lo que el cliente quiere. | Alta | Pasarlos al PRD como decisiones confirmadas, luego historias y specs nuevas. |
| D-06 | Verificación de pantallas hecha con un script de Playwright que no está en el repositorio, y sin pruebas automáticas de interfaz. Solo las reglas de `src/dominio/` tienen pruebas en el repositorio. | Un cambio de pantalla puede romper algo sin que nada falle. | Media | Agregar Playwright como dependencia de desarrollo y guardar el script en el repositorio. |
| D-07 | Criterios solo verificados por prueba unitaria, no en pantalla: H-02.b, H-02.e, H-03.a a H-03.c, H-06.b, H-06.c, H-07.f, H-08.c a H-08.e, H-11.b, H-11.f, H-12.a, H-13.d, H-13.f. | La regla existe en el dominio pero la pantalla podría no usarla bien. | Media | Recorrerlos en pantalla y anotarlos en cada spec. |
| D-08 | ~~Candado de edición sin comprobar.~~ **Cerrada en la spec 05**: `tomar_edicion` lo resuelve en la base con vencimiento de 10 minutos. | Queda la liberación con `pagehide` sin `keepalive`; si falla, el candado vence solo a los 10 minutos. | Cerrada | — |
| D-09 | Las horas se comparan con el reloj y la zona horaria del navegador (disponibilidad por día y hora, vencimientos). | Un celular con la hora mal daría estados mal. | Media | Comparar contra la hora del servidor. |
| D-10 | El mapa de zonas es un plano esquemático de bloques, no un mapa real. | El cliente sugirió probar un mapa del campus en 2D o 3D. | Media | Decidir con el cliente (pregunta abierta en `demo-2-dic.md`). |
| D-11 | Los hooks (`.claude/hooks/`) se probaron ejecutando los scripts a mano con entradas de ejemplo, y la skill `/siguiente-spec` no se ha corrido de punta a punta. | Podrían fallar dentro de Claude Code de una manera que no vi. | Media | Usarlos en la primera spec nueva y corregir lo que falle. |
| D-12 | No se construyó R28 (evidencia opcional al completar) ni el modo demo ni el registro de auditoría (Could). | Ninguno, el cliente no los pidió como prioridad. | Baja | Después de lo demás. |
| D-13 | La app está publicada en Vercel desde `main`, pero con la protección de Vercel activa: solo abre quien inicia sesión en Vercel con una cuenta del equipo. | El cliente y el docente no pueden abrirla sin cuenta. | Alta | En Vercel, Settings → Deployment Protection → apagar «Vercel Authentication». Lo hace Justin. |
| D-14 | Tablero y listas probados con 7 tareas y 6 cuentas de ejemplo. | No se vio el estado vacío ni el rendimiento con más datos. El cliente dijo que serán unas 10 personas como máximo. | Baja | Probar con unas 30 tareas. |
| D-15 | La columna `correo` y `telefono` de `perfiles` es visible para quien puede ver ese perfil (R26). | Un staff ve el contacto de quienes comparten tarea con él. Es lo que pide R26, pero no hay vista que oculte columnas. | Baja | Vista con solo las columnas necesarias. |
| D-16 | Funciones de dominio sin uso tras Supabase: `autenticar`, `cambiarContrasenaPropia`, `quitarDeTareas` (con sus pruebas). | Código muerto. | Baja | Borrarlas. |
| D-17 | R5 (choque de horario del staff) y la disponibilidad se validan solo en la interfaz. | Un cliente modificado podría asignar fuera de disponibilidad. | Media | Validar en `guardar_tarea`. |
| D-18 | PostgREST devuelve como máximo 1000 filas por consulta. | Con más de 1000 pasos o tareas la app dejaría de mostrar datos. El cliente dijo que serán unas 10 personas. | Baja | Paginar en `cargarTodo`. |
| D-19 | La app no se ha recorrido en un navegador contra Supabase real, ni se corrió `rls-real.mjs`. | Un fallo de integración podría no haberse visto. | Alta | Recorrido en el despliegue de Vercel con dos sesiones. |
| D-20 | `guardar_tarea` de 7 parámetros sigue activa en la base de datos junto a `guardar_tarea_v2` (migraciones 009 a 011). | Código duplicado; la vieja ignora las indicaciones. | Media | Después de unir la spec 06 a `main`: quitarle el permiso y borrarla. |
| D-21 | «Disponibles por día» y la disponibilidad usan la hora del dispositivo, no la de Ecuador. | Un celular configurado en otra zona vería otro día después de las 19:00. | Baja | Calcular el día con `America/Guayaquil` si el cliente usa equipos fuera del país. |
| D-22 | Si un administrador edita los datos de alguien mientras esa persona cambia su nombre, el formulario abierto puede devolver el nombre anterior. | Un nombre se pisa sin aviso. | Baja | Comparar con el valor leído antes de guardar o editar solo los campos cambiados. |
| D-23 | Desactivar y reactivar casi al mismo tiempo puede dejar a alguien activo pero bloqueado para entrar. | Poco probable (menos de un segundo). | Baja | Hacer la acción `activo` en una sola transacción o volver a leer el estado al final. |
| D-24 | El servidor confía en el tipo de archivo que declara el navegador al subir una foto; no revisa el contenido. | Un archivo que no es imagen se ve como iniciales; no se ejecuta nada. | Baja | Validar la cabecera del archivo en una función de servidor. |
| D-25 | Las fotos cambiadas o quitadas quedan en Storage (máximo 20 por persona; solo las ve su dueño). | Ocupa espacio del plan gratis. | Baja | Una tarea programada que borre lo que no esté en `perfiles.foto`. |
| D-26 | Las funciones `security definer` anteriores a la spec 09 usan `set search_path = public` sin `pg_temp` al final. | Solo un usuario que pueda crear objetos temporales en la misma sesión podría aprovecharlo; en Supabase los clientes no ejecutan SQL libre. | Baja | `alter function … set search_path = public, pg_temp` en todas, en una migración propia. |
| D-27 | El mapa 3D depende de OpenFreeMap (gratis, sin acuerdo de servicio). | Si se cae, el mapa vuelve a la lista con un aviso. | Baja | Tener a mano otro estilo gratuito o servir las teselas del campus desde el propio proyecto. |

## // Lo que no es deuda

- Fuentes locales en `public/fuentes/` (sin Google Fonts) y tokens en `src/styles/tokens.css`.
- `.env.local` está en `.gitignore` y en el código solo hay la URL y la clave pública de Supabase, no claves secretas. Nunca se usará la `service_role` en el frontend.
