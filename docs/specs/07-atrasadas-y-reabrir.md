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
| Correcciones de la revisión | Migración `013_correcciones_atrasadas_y_reabrir`: en una atrasada no se desmarca el último paso (se perdería el permiso de terminarla); no se marca mientras un administrador le cambia la fecha (si no, al guardar se pierden pasos, S-22); al reabrir queda `completada_antes_por` y salen los responsables desactivados; la aclaración se recorta igual en los dos lados; mensajes claros para quien no empezó. En la pantalla, una atrasada completa se puede finalizar aunque la persona tenga otra en ejecución (R11 solo frena el marcado). | Hallazgos 1 a 16 de la revisión adversarial. |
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

- `npm test`: 74 pruebas pasan (21 de esta spec, en `src/dominio/atrasadas-reabrir.test.ts`). `npm run build` compila sin errores de tipos.
- Base de datos real (`supabase/pruebas/spec-07.sql`, dos bloques que se deshacen solos), 10-dic-2026:
  - H-24.a Ana marca otro paso de su atrasada: OK. H-24.g la finaliza: OK.
  - H-24.b una vencida sin empezar: rechazada («La tarea venció…»).
  - H-24.d Luis no marca ni finaliza la atrasada de Ana: rechazado («Está atrasada: solo la puede terminar quien la empezó.»). Tampoco guarda observaciones.
  - H-24.h con su atrasada, Ana empieza otra tarea: OK. Mientras tanto R11 no la deja marcar la atrasada, pero sí finalizarla si ya está completa.
  - H-24.f el administrador le cambia la fecha: queda pendiente y conserva el paso marcado.
  - Desmarcar el último paso de una atrasada: rechazado. Marcar con un administrador cambiando la fecha: rechazado.
  - H-25.f el staff no reabre; H-25.g no se reabre una no completada; H-25.b fecha pasada rechazada.
  - H-25.c/d reabierta: aclaración agregada, observaciones conservadas, `reabierta_veces` = 1, 0 pasos marcados, `completada_antes_por` guardado, un responsable desactivado sale y una aclaración vacía no se agrega.
- Revisión adversarial con el agente `revisor-adversarial`: 4 hallazgos importantes y 12 menores, todos corregidos o anotados (abajo).
- No verificado: el recorrido en el navegador con dos cuentas reales (lo hace Justin en el sitio publicado).

## // Pendientes

- Preguntar al cliente el 14 de diciembre: cuánto puede seguir abierta una atrasada y quién la cierra (S-27), y qué se conserva al reabrir (S-28), incluido si la tarea reabierta sigue contando en el historial de quien la había completado (R25).
- Al finalizar una reabierta, la observación nueva reemplaza a la anterior; la pantalla avisa que se agregue sin borrar. Si el cliente quiere un historial de observaciones, va como deuda técnica.
