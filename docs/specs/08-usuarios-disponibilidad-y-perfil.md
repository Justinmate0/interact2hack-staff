# Spec 08 · Desactivar usuarios, disponibles por día y perfil propio

Rama: `spec/08-usuarios-disponibilidad-y-perfil` · Backlog: `docs/backlog/E11-usuarios-disponibilidad-y-perfil.md` · Épica E11 (Must)

## // Historia

Como administrador quiero desactivar usuarios sin perder su registro y saber quién del staff está cada día, y como usuario quiero cambiar mi nombre y mi foto, porque así lo pidió el cliente en la demo del 2 de diciembre (C-05, C-08, C-09 y C-10).

## // Reglas del PRD que cubre

R2 (cambia: nombre y foto propios), R3 (desactivar en vez de eliminar), R5, R23 (desactivar, N-19), R31 (nueva: disponibles por día). Origen: N-19, N-20, N-21. Supuestos: S-18 (cambia), S-24, S-29 (nuevo).

## // Criterios

H-26.a a H-26.e, H-27.a a H-27.e y H-28.a a H-28.f. Los criterios de las specs 01 a 07 deben seguir cumpliéndose.

## // Decisiones técnicas

| Tema | Decisión | Por qué |
| --- | --- | --- |
| Desactivar | La función `admin-usuarios` ya cambia `activo` y bloquea el acceso (spec 05). Aquí solo cambia la pantalla: «Desactivar», sección «Desactivados» y «Reactivar». | C-08 ya estaba en la base de datos; faltaba que se viera y se pudiera deshacer. |
| Disponibles por día | Función pura `disponiblesEnDia(usuarios, fecha)` en `src/dominio/usuarios.ts`: usa el rango semanal del día (S-29), ordena por hora de inicio y pone «Todo el día» a quien no tiene horario. | No cambia la base de datos. La regla vive en el dominio con pruebas. |
| Nombre propio | Función `cambiar_mi_nombre(p_nombre)` `security definer`: solo cambia la fila de quien llama, recorta espacios, de 1 a 80 caracteres. | RLS de perfiles sigue de solo lectura; la única forma de escribir es la función (H-19). |
| Foto | Bucket privado `avatares` en Supabase Storage. Cada uno sube solo a su carpeta `<uid>/` (política con `storage.foldername`). Límite 1 MB y solo `image/webp`, `image/jpeg`, `image/png`. La ruta se guarda con `poner_mi_foto(p_ruta)`, que exige que empiece con su id. Se lee con URLs firmadas de 1 hora. | Privado: las fotos del staff no quedan públicas en internet (S-18). Las políticas de Storage son RLS: la regla está en la base de datos. |
| Tamaño | El navegador recorta la imagen al centro y la baja a 256 × 256 en WebP (calidad 0,85) antes de subirla. | Pesa unos 15 a 30 KB: el plan gratis alcanza de sobra. |
| Migración | `014_perfil_nombre_y_foto.sql`: columna `perfiles.foto`, las dos funciones, el bucket y sus políticas. Sin `drop` ni políticas de borrado: quitar la foto pone `foto` en null; cada subida crea un archivo nuevo (D-25). | AGENTS.md: migración numerada y toda tabla con RLS. |
| Correcciones de la revisión | `015_correcciones_perfil_y_fotos.sql`: cada uno ve solo las fotos puestas en perfiles que puede ver y las de su carpeta (las viejas o quitadas no las ve nadie más, y un desactivado no ve ninguna); máximo 20 archivos por persona; el bucket queda privado y con límites aunque ya existiera; nombres sin caracteres invisibles, de control ni de dirección de texto; un administrador puede quitar la foto de otro (`quitar_foto_de`). En la pantalla: «(desactivado)» en vez de «(eliminado)», el día elegido se guarda por fecha, motivo «Sin conexión» en los botones, errores de foto debajo y «Todo el día» igual en todas partes. | Hallazgos 1 a 15 de la revisión adversarial. Lo que queda está en D-21 a D-25. |

## // Pantallas

Wireframes dibujados el 13-dic a partir de esta sección, después del código (deuda D-04): muestran la estructura, no el diseño final.

| Pantalla | Wireframe |
| --- | --- |
| Equipo | `wireframes/01-equipo.svg` |
| Perfil | `wireframes/02-perfil.svg` |
| Tablero | `wireframes/03-tablero-hoy.svg` |

- **Equipo:** selector de días (hoy y 6 más, chips de 44 px), lista «Disponibles ese día», luego Staff y Administradores como antes, y al final «Desactivados» plegado. En la ficha, «Desactivar usuario» con confirmación; en un desactivado, «Reactivar».
- **Tablero:** tarjeta «Hoy en el evento» debajo de los indicadores.
- **Perfil:** avatar grande con la foto, botones «Cambiar nombre», «Poner foto» o «Cambiar foto» y «Quitar foto».

## // Archivos

| Archivo | Qué cambia |
| --- | --- |
| `src/dominio/usuarios.ts` | `disponiblesEnDia`, `proximosDias`, `validarNombre`, `Usuario.foto` (con pruebas en `usuarios-dia-perfil.test.ts`). |
| `src/datos/servicio.ts`, `src/datos/mapeo.ts` | `foto` en perfiles, URLs firmadas, `cambiarMiNombre`, `subirMiFoto`, `quitarMiFoto`. |
| `src/componentes/foto.ts` | Recorta y reduce la imagen con `canvas`. |
| `src/pantallas/Equipo.tsx`, `Admin.tsx`, `Perfil.tsx`, `comunes.tsx` | Lo de arriba; `Avatar` con foto. |
| `DESIGN.md` | Selector de días, tarjeta «Hoy en el evento», marca «Desactivado», avatar con foto. |
| `supabase/migraciones/014_*.sql`, `supabase/schema.sql`, `supabase/pruebas/spec-08.sql` | Migración, estado final y pruebas en el Supabase real. |

## // Verificación

1. `npm test` y `npm run build`.
2. Base de datos real: Ana cambia su nombre y no el de Luis; un nombre vacío o de más de 80 se rechaza; `poner_mi_foto` con la carpeta de otro se rechaza; las políticas del bucket solo dejan escribir en la propia carpeta.
3. Revisión adversarial con el agente `revisor-adversarial`.

## // Resultados

- `npm test`: 82 pruebas pasan (13 de esta spec en `src/dominio/usuarios-dia-perfil.test.ts`). `npm run build` compila sin errores de tipos.
- Base de datos real (`supabase/pruebas/spec-08.sql`, dos bloques que se deshacen solos), 10-dic-2026, 27 casos, todos OK:
  - Nombre: Ana cambia el suyo; vacío, 81 caracteres, espacio duro, ancho cero, texto invertido y salto de línea se rechazan; tildes y ñ se aceptan. Escribir `perfiles` directo: «permission denied». Anónimo y desactivado no cambian nombre.
  - Fotos: Ana sube a su carpeta; a la de Luis o con otro nombre de archivo, no; no puede poner como foto una ajena ni una que no existe; pone y quita la suya. Luis ve la foto puesta de Ana pero no la vieja, y deja de verla cuando un administrador la quita; el staff no quita fotos ajenas. El archivo 21 se rechaza. Anónimo y desactivado no ven ninguna.
- Función `admin-usuarios` v3 desplegada (textos «desactivar» y nombre de 80 como máximo); sin sesión responde 401.
- Revisión adversarial con el agente `revisor-adversarial`: 2 hallazgos importantes y 13 menores, corregidos o anotados como deuda (D-21 a D-25).
- No verificado: subir una foto real desde un celular y el recorrido en el navegador con cuentas reales (lo hace Justin en el sitio publicado).

## // Pendientes

- Preguntar al cliente el 14 de diciembre: cómo se une cada estudiante a un día (encuesta de WhatsApp o lo marca él) y si hace falta disponibilidad por fecha exacta (S-29); si los estudiantes pueden cambiar algo más de su perfil y si se permiten dos personas con el mismo nombre (S-18).
