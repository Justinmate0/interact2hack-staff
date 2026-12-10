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
| Lugar «Otro» | `resolverLugar` (dominio, puro) limpia el nombre, lo compara sin mayúsculas con la lista y devuelve el existente o uno nuevo. `guardar_tarea` crea el lugar si no existe, solo para administradores y con tope de 60 caracteres. | El lugar nuevo queda en la lista (S-26) en la misma operación que guarda la tarea: no quedan lugares sueltos si algo falla. |
| Buscador | `buscarPorNombre` (dominio, puro) ignora mayúsculas y tildes. Quien ya estaba elegido sigue elegido aunque la búsqueda lo oculte. | H-22.b y H-22.c. |
| Indicaciones | Columna nueva `indicaciones text not null default ''` en `tareas` (máximo 1000 caracteres) y parámetro nuevo en `guardar_tarea`. Es distinta de `observaciones`, que escribe el staff (R15). | H-23.e: no mezclar lo que dice el administrador con lo que responde el staff. |
| Migración | `009_indicaciones_y_lugar_otro` y `010_guardar_tarea_v2_sin_ambiguedad`: agregan la columna y crean `guardar_tarea_v2` (la misma función con un parámetro más y con la creación del lugar; la anterior sigue hasta publicar la spec). | AGENTS.md: cambios de base de datos por migración numerada. |

## // Archivos

| Archivo | Qué cambia |
| --- | --- |
| `src/dominio/tareas.ts` | `Tarea.indicaciones`, `resolverLugar`, `validarIndicaciones` (con pruebas). |
| `src/dominio/usuarios.ts` | `buscarPorNombre` (con pruebas). |
| `src/datos/mapeo.ts`, `src/datos/servicio.ts` | Leen y mandan `indicaciones`; `guardarTarea` manda el lugar escrito. |
| `src/pantallas/Admin.tsx`, `src/pantallas/Staff.tsx` | «Otro», buscador, campo de indicaciones y su lectura en los detalles. |
| `src/styles/app.css`, `DESIGN.md` | Borde de tarjetas y encabezados (§7.4, §7.13) y campos nuevos (§7.2). |
| `supabase/schema.sql` | Estado final con la migración 009. |

## // Verificación

1. `npm test` y `npm run build`.
2. Base de datos real: `guardar_tarea` con lugar nuevo como administrador (crea el lugar) y como staff (rechaza); indicaciones de 1001 caracteres rechazadas.
3. Revisión adversarial con el agente `revisor-adversarial`.

## // Resultados

Pendiente.

## // Pendientes

- Preguntar al cliente el 14 de diciembre si el lugar escrito con «Otro» debe quedar en la lista (S-26).
