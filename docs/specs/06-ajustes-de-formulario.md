# Spec 06 · Ajustes de formulario pedidos por el cliente

Rama: `spec/06-ajustes-de-formulario` · Backlog: `docs/backlog/E9-ajustes-de-formulario-del-cliente.md` · Épica E9 (Must)

## // Historia

Como administrador quiero poder escribir un lugar nuevo, buscar responsables, dejar una indicación extra en la tarea y ver qué se puede tocar, porque así lo pidió el cliente en la demo del 2 de diciembre (C-01 a C-04).

## // Reglas del PRD que cubre

R7 (la tarea suma «indicaciones adicionales»), R8 (la opción «Otro» y el lugar nuevo que queda en la lista, S-26), R5 (el buscador filtra a los disponibles). Origen: N-13 a N-16.

## // Criterios

H-20.a a H-20.c, H-21.a a H-21.f, H-22.a a H-22.d, H-23.a a H-23.e. Los criterios de las specs 01 a 05 deben seguir cumpliéndose.

## // Decisiones técnicas

| Tema | Decisión | Por qué |
| --- | --- | --- |
| Borde | Las tarjetas tocables y los encabezados de grupo usan `--color-borde-control` en lugar de `--color-borde`. DESIGN.md §7.4 y §7.13 lo dicen. | Es el borde de los controles: ya cumple contraste y ya cambia con el tema (H-20.b). No hay valores nuevos. |
| Lugar «Otro» | `resolverLugar` (dominio, puro) limpia el nombre, lo compara sin mayúsculas con la lista y devuelve el existente o uno nuevo. `guardar_tarea_v2` crea el lugar si no existe, solo para administradores y con tope de 60 caracteres (también como `check` en la tabla `lugares`). | El lugar nuevo queda en la lista (S-26) en la misma operación que guarda la tarea: no quedan lugares sueltos si algo falla. |
| Buscador | `buscarPorNombre` (dominio, puro) ignora mayúsculas y tildes. Quien ya estaba elegido sigue elegido aunque la búsqueda lo oculte. | H-22.b y H-22.c. |
| Indicaciones | Columna nueva `indicaciones text not null default ''` en `tareas` (máximo 1000 caracteres) y parámetro nuevo en `guardar_tarea`. Es distinta de `observaciones`, que escribe el staff (R15). | H-23.e: no mezclar lo que dice el administrador con lo que responde el staff. |
| Migración | Migraciones 009, 010 y 011 (archivos en `supabase/migraciones/`): agregan la columna y crean `guardar_tarea_v2` (la misma función con un parámetro más y con la creación del lugar). `guardar_tarea` de 7 parámetros sigue activa para el sitio ya publicado hasta que esta spec se una a `main`. | AGENTS.md: cambios de base de datos por migración numerada. |

## // Archivos

| Archivo | Qué cambia |
| --- | --- |
| `src/dominio/tareas.ts` | `Tarea.indicaciones`, `resolverLugar`, `validarIndicaciones` (con pruebas). |
| `src/dominio/usuarios.ts` | `buscarPorNombre` (con pruebas). |
| `src/datos/mapeo.ts`, `src/datos/servicio.ts` | Leen y mandan `indicaciones`; `guardarTarea` llama a `guardar_tarea_v2` y manda el lugar escrito. |
| `src/pantallas/Admin.tsx`, `src/pantallas/Staff.tsx` | «Otro», buscador, campo de indicaciones y su lectura en los detalles. |
| `src/styles/app.css`, `DESIGN.md` | Borde de tarjetas y encabezados (§7.4, §7.13) y campos nuevos (§7.2). |
| `supabase/schema.sql`, `supabase/migraciones/`, `supabase/pruebas/spec-06.sql` | Estado final, migraciones numeradas y pruebas de H-21 y H-23 en el Supabase real. |

## // Verificación

1. `npm test` y `npm run build`.
2. Base de datos real: `guardar_tarea` con lugar nuevo como administrador (crea el lugar) y como staff (rechaza); indicaciones de 1001 caracteres rechazadas.
3. Revisión adversarial con el agente `revisor-adversarial`.

## // Resultados

Verificado el 10 de diciembre de 2026:

- `npm test` (53 pruebas) y `npm run build`.
- `supabase/pruebas/spec-06.sql` en el Supabase real: el administrador crea un lugar nuevo y guarda indicaciones (H-21.d, H-23.c); el mismo lugar con otras mayúsculas no se duplica (H-21.c); 1001 caracteres de indicaciones y 61 de lugar se rechazan, también al insertar directo (H-21.e, H-23.d); el staff no puede crear tareas ni lugares (H-21.f).
- Revisión adversarial: 7 hallazgos, corregidos (Enter en el buscador guardaba la tarea, el campo de búsqueda sin estilo, tope de 60 solo en la función, `agregarLugar` sin tope, recorte en el servidor, conteo de caracteres con emojis, aviso con icono, foco en «Nombre del lugar»).

No verificado: la pantalla en un navegador contra Supabase (el contenedor no llega a `*.supabase.co`), capturas de H-20 y recorrido de H-22. Se prueba en la vista previa de Vercel.

## // Pendientes

- Después de unir esta spec a `main`: quitar el permiso de `guardar_tarea` de 7 parámetros y borrarla (la llamada ya usa `guardar_tarea_v2`).
- Preguntar al cliente el 14 de diciembre si el lugar escrito con «Otro» debe quedar en la lista (S-26).
