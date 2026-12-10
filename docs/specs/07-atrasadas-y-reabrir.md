# Spec 07 · Tareas atrasadas y reabrir una completada

Rama: `spec/07-atrasadas-y-reabrir` · Backlog: `docs/backlog/E10-atrasadas-y-reabrir.md` · Épica E10 (Must)

## // Historia

Como estudiante quiero terminar lo que empecé aunque pase la hora límite, y como administrador quiero reabrir una tarea que quedó mal hecha, porque así lo pidió el cliente en la demo del 2 de diciembre (C-06 y C-07).

## // Reglas del PRD que cubre

R9 (atrasada), R11 y R12 (no cambian: la atrasada no bloquea a nadie), R14 (finalizar), R20 (vencida y atrasada), R30 (reabrir). Origen: N-17, N-18, S-27, S-28. Cambian S-03 y S-16.

## // Criterios

H-24.a a H-24.h y H-25.a a H-25.g. Los criterios de las specs 01 a 06 deben seguir cumpliéndose.

## // Decisiones técnicas

| Tema | Decisión | Por qué |
| --- | --- | --- |
| Estado | No hay un sexto estado. «Atrasada» es una vencida que quien la ejecuta había empezado (`ejecuta_por` y algún paso marcado). Función pura `esAtrasada`. | Los cinco estados de R9 siguen igual y el borde, los contadores y el mapa no cambian; solo se agrega una marca y un grupo. |
| Quién puede terminarla | Solo quien la ejecuta. La base de datos lo comprueba en `marcar_paso`, `guardar_observaciones` y `finalizar_tarea`: pasada la hora, solo pasa si `ejecuta_por` es quien llama y hay pasos marcados. | H-24.d: la regla la cumple la base de datos, no la pantalla (H-19). |
| Cuánto dura abierta | Hasta que se finalice o un administrador cambie la fecha (S-27). No se cierra sola. | El cliente no lo decidió; es lo más simple y no pierde trabajo. Se pregunta el 14-dic. |
| R11 | La atrasada no cuenta como «en ejecución»: quien la dejó puede empezar otra. | Si contara, una tarea abandonada dejaría atrapado al estudiante (S-19). |
| Reabrir | Función `reabrir_tarea(tarea, vence, aclaracion)` solo para administradores. Pone `completada_por` y `ejecuta_por` en null, desmarca los pasos, cambia la fecha, agrega la aclaración a `indicaciones` (máximo 1000) y suma 1 a `reabierta_veces`. | S-28. La marca «Reabierta» deja rastro de que la tarea ya se hizo una vez. |
| Migración | `012_atrasadas_y_reabrir` (archivo en `supabase/migraciones/`): cambia las tres funciones del staff, agrega la columna `reabierta_veces` y la función nueva. No usa `drop`. | AGENTS.md: migración numerada. |

## // Archivos

| Archivo | Qué cambia |
| --- | --- |
| `src/dominio/tareas.ts` | `esAtrasada`, grupo `atrasadas`, `puedeMarcar` y `textoRestante` con atrasadas, `reabrir`, `puedeReabrir`, `Tarea.reabiertaVeces` (con pruebas). |
| `src/datos/mapeo.ts`, `src/datos/servicio.ts` | Leen `reabierta_veces`; `reabrirTarea`. |
| `src/pantallas/Staff.tsx`, `TarjetaAdmin.tsx`, `Admin.tsx` | Marca «Atrasada», grupo, botón «Reabrir» y su hoja. |
| `src/componentes/Basicos.tsx`, `DESIGN.md` | Marcas «Atrasada» y «Reabierta». |
| `supabase/schema.sql`, `supabase/migraciones/012_*.sql`, `supabase/pruebas/spec-07.sql` | Estado final, migración y pruebas en el Supabase real. |

## // Verificación

1. `npm test` y `npm run build`.
2. Base de datos real: el que ejecutaba puede marcar y finalizar pasada la hora (H-24.a, H-24.g); otro usuario y quien no había empezado no (H-24.b, H-24.d); reabrir como administrador y rechazo para staff (H-25).
3. Revisión adversarial con el agente `revisor-adversarial`.

## // Resultados

Pendiente.

## // Pendientes

- Preguntar al cliente el 14 de diciembre: cuánto puede seguir abierta una atrasada y quién la cierra (S-27), y qué se conserva al reabrir (S-28).
