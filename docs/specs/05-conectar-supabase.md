# Spec 05 · Conectar Supabase

Rama: `spec/05-conectar-supabase` · Backlog: `docs/backlog/E8-datos-reales-y-sincronizacion.md` · Épica E8 (Must)

## // Historia

Como administrador quiero que lo que hago en un dispositivo lo vea el staff en el suyo, en vivo, con cuentas reales y sin que nadie pueda saltarse las reglas desde el navegador.

## // Reglas del PRD que cubre

R1 a R4 (perfiles, cuentas creadas por un administrador, master, contraseñas), R11 (una en ejecución), R12 (bloqueo en ejecución), R13 (candado de edición), R16 (quién ejecuta), R24 (cada perfil ve lo suyo). No cambia ninguna regla: cambia quién las hace cumplir.

## // Criterios

H-17.a a H-17.c, H-18.a a H-18.d, H-19.a a H-19.d. Los criterios H-01 a H-16 de las specs 01 a 04 deben seguir cumpliéndose.

## // Decisiones técnicas

| Tema | Decisión | Por qué |
| --- | --- | --- |
| Servicio | Supabase gratis, proyecto `interact2hack-staff` (us-east-1). | Es el stack del curso. El cliente dijo que pagar sería solo por un mes (N-12); el plan gratis alcanza para unas 10 personas. |
| Acceso | Supabase Auth con correo y contraseña. La sesión queda guardada en el dispositivo. | Contraseñas con hash (cierra D-02) y recuperación real por correo (R4). |
| Crear usuarios y cambiar contraseñas ajenas | Función de servidor `admin-usuarios` (Edge Function). Comprueba que quien llama es administrador activo y usa la clave secreta solo dentro del servidor. | Crear cuentas en Auth necesita la clave `service_role`, que nunca va al frontend (AGENTS.md). |
| Reglas | RLS en las 5 tablas y funciones `security definer` para cada acción (guardar, eliminar, tomar y soltar edición, marcar paso, guardar observaciones, finalizar). | Así R11, R12, R13 y R24 las cumple la base de datos aunque alguien manipule la pantalla (H-19). |
| Candado R13 | `tomar_edicion` falla si otro administrador la tiene; el candado vence a los 10 minutos. | Cierra D-08: antes se tomaba sin comprobar y se soltaba solo al cerrar la pestaña. |
| En vivo | Supabase Realtime (cambios de Postgres) en las 5 tablas. Al llegar un cambio, la app vuelve a leer los datos (máximo una vez cada 300 ms). | H-17. El plan gratis permite 200 conexiones a la vez y 100 mensajes por segundo. |
| Cambios en pantalla | Optimistas: la pantalla cambia al instante y, si la base de datos rechaza, vuelve a los datos reales y muestra el motivo. | Se siente rápido en el celular sin mentir (H-17.c, R27). |
| Ids | uuid generados en el navegador con `crypto.randomUUID()`. | Cierra la otra mitad de D-08 (`t` + `Date.now()`). |
| Datos de ejemplo | Las mismas 6 cuentas y 7 tareas del prototipo, cargadas en la base de datos. «Reiniciar datos de ejemplo» llama a `reiniciar_demo()`, solo para administradores. | La demostración del 14 de diciembre necesita volver al punto de partida. |

## // Pantallas

No cambian. Lo nuevo es el formulario «Crea tu contraseña nueva» que aparece al abrir el enlace de recuperación (H-18.c), y los mensajes de error que vienen de la base de datos.

## // Archivos

| Archivo | Qué hace |
| --- | --- |
| `supabase/schema.sql` | Esquema completo tal como está en Supabase: tablas, RLS, funciones, Realtime. |
| `supabase/semilla.sql` | Cuentas y tareas de ejemplo (`reiniciar_demo`). |
| `supabase/functions/admin-usuarios/index.ts` | Crear usuario, cambiar contraseña ajena, activar o desactivar. |
| `src/datos/cliente.ts` | Cliente de Supabase con la URL y la clave pública de `.env.local`. |
| `src/datos/mapeo.ts` | Convierte filas de la base de datos a los tipos del dominio (puro, con pruebas). |
| `src/datos/servicio.ts` | Único lugar que lee y escribe: cargar todo, escuchar cambios y cada acción. |
| `src/App.tsx` | Sesión real, carga inicial, escucha en vivo y acciones optimistas. |
| `src/pantallas/*` | Llaman a las acciones del servicio en vez de cambiar el estado local. |
| `.env.example` | Nombres de las dos variables, sin valores. |

## // Verificación

1. `npm test` y `npm run build`.
2. Pruebas de RLS en Supabase real con dos cuentas (staff y administrador), con la clave pública, igual que lo haría un atacante desde el navegador.
3. Recorrido con Playwright a 390 px: dos navegadores a la vez (administrador y staff), crear tarea en uno y verla aparecer en el otro; marcar un paso y ver el tablero cambiar.

## // Resultados

Pendiente.

## // Pendientes

Pendiente.

## // Revisión adversarial

Pendiente.
