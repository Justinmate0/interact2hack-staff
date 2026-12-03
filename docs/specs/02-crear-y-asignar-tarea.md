# Spec 02 · Crear y asignar una tarea

Rama: `spec/02-crear-y-asignar-tarea` · Backlog: `docs/backlog/E2-disponibilidad-y-lugares.md` y `E3-tareas-y-asignacion.md` · Épicas E2 y E3 (Must)

## // Historia

Como administrador quiero crear una tarea con su checklist, lugar y hora límite, y asignarla a uno o varios estudiantes disponibles, para que el staff sepa qué hacer y hasta cuándo.

## // Reglas del PRD que cubre

R5 (disponibilidad, S-14, S-25), R6 (imprevistos), R7 (datos de la tarea, S-13), R8 (lugares), R9 (estados al crear), R12 (bloqueo en ejecución), R13 (dos administradores), R17 (urgente abierta, S-20), R20 (reasignar vencida, S-22), R23 (completadas y eliminadas, S-06), R29 (aviso de choque de hora, S-05).

## // Criterios

H-05.a a H-05.c, H-06.a a H-06.c, H-07.a a H-07.f, H-08.a a H-08.e y H-09.a del backlog.

## // Pantallas

| Pantalla | Wireframe | Captura |
| --- | --- | --- |
| Nueva tarea (hoja) | `wireframes/01-nueva-tarea.svg` | `capturas/01-nueva-tarea-vacia.png`, `02-titulo-obligatorio.png`, `03-formulario-lleno.png`, `04-tarea-creada.png` |
| Detalle de tarea del administrador | `wireframes/02-detalle-admin.svg` | `capturas/05-detalle-admin-editable.png`, `06-en-ejecucion-bloqueada.png` |

Comparaciones en `comparaciones/`. Componentes de `DESIGN.md`: Hoja, Campo, Casilla, Botón primario, Aviso superior, Marca «En edición».

## // Archivos

| Archivo | Qué hace |
| --- | --- |
| `src/dominio/tareas.ts` | `puedeEditar`, `puedeEliminar`, `eliminarTarea`, `aplicarEdicion`, `choqueDeHora`, `agregarLugar`, `LUGARES` |
| `src/dominio/usuarios.ts` | `estaDisponible`, `disponiblesPara`, `resumenDisponibilidad` |
| `src/dominio/tareas.test.ts`, `src/dominio/usuarios.test.ts` | Pruebas de esas reglas |
| `src/pantallas/Admin.tsx` | Formulario de crear y editar, detalle, eliminar, bloqueo R13 |
| `src/pantallas/TarjetaAdmin.tsx` | Marca «En edición por [nombre]» |
| `src/pantallas/Mapa.tsx` | «Agregar lugar» (R8) |
| `src/componentes/Hoja.tsx` | Hoja que sube desde abajo |

## // Verificación

1. `npm test`.
2. Playwright a 390 px: crear tarea sin título, con título y pasos, y con responsables; abrir una pendiente y una en ejecución en el detalle; leer qué estudiantes ofrece el formulario para el jueves a las 10:00.
3. Capturas comparadas con el wireframe.

## // Resultados

Corrido el 2 de diciembre de 2026. `npm test` 36 de 36, `npm run build` sin errores.

| Criterio | Cómo se comprobó | Resultado |
| --- | --- | --- |
| H-05.a, H-05.b | Pruebas de `usuarios.test.ts` (rango por día, día sin rango, resumen). Captura de Equipo con los horarios | Cumple en dominio |
| H-05.c | Prueba unitaria de `estaDisponible`; en pantalla, el formulario cambia de oferta según la hora | Cumple, ver H-07.c |
| H-06.a | El formulario muestra la lista de cinco lugares (`capturas/03-formulario-lleno.png`) | Cumple |
| H-06.b | Solo prueba unitaria de `agregarLugar` | Cumple en dominio, no recorrido en pantalla |
| H-06.c | No verificado en pantalla | Sin verificar |
| H-07.a | Playwright: sin título no se guarda ni aparece «Tarea creada» | Cumple |
| H-07.b | Playwright: con título, lugar, fecha y 2 pasos sale «Tarea creada.» y la tarea está en el tablero | Cumple |
| H-07.c | Playwright: el jueves a las 10:00 solo se ofrece a Ana Torres y Luis Vega. Mía Salazar (14:00 a 23:00) y Pablo Mena (vie a dom) no salen. A las 20:00 sí aparece Mía | Cumple |
| H-07.d | Playwright: sin responsables queda en No asignado con «Sin responsables» | Cumple |
| H-07.e | La tarea urgente de ejemplo se ve pendiente y «Abierta a todo el staff»; no se creó una nueva desde la pantalla | Cumple por observación, creación sin verificar |
| H-07.f | Solo prueba unitaria de `choqueDeHora` | Cumple en dominio, el aviso en pantalla no se vio |
| H-08.a | Playwright: el detalle de una pendiente ofrece Editar y Eliminar | Cumple (no se guardó una edición) |
| H-08.b | Playwright: en una tarea en ejecución, Editar queda deshabilitado con el motivo | Cumple |
| H-08.c, H-08.d, H-08.e | Pruebas unitarias de `puedeEditar`, `puedeEliminar`, `eliminarTarea` | Cumple en dominio. R13 con dos pestañas no se probó hoy |
| H-09.a | Prueba unitaria de `aplicarEdicion` (S-22). En pantalla, el detalle de una vencida ofrece cambiar fecha o reasignar | Cumple en dominio |

Comportamientos extra que ya tiene el formulario y esta spec no pedía: exige al menos un paso y una fecha futura, y al editar vuelve a comprobar que nadie la haya empezado a ejecutar mientras tanto (R12).

Diferencias con el wireframe: la hoja real agrupa Responsables con avatares de iniciales y el texto de ayuda de R5; el wireframe los muestra como filas planas. El orden de los campos coincide.

## // Pendientes

- Pedidos del cliente del 2 de diciembre que tocan esta spec: lugar «Otro» con texto libre (C-02, choca con R8), buscador al elegir responsables (C-03), campo de observaciones adicionales (C-04) y ver quién está disponible por fecha (C-05).
- Verificar en pantalla H-06.c, H-07.e, H-07.f y R13 con dos pestañas.
- Sin servidor: dos administradores en dispositivos distintos no se ven entre sí (D-01).

## // Revisión adversarial

Hecha el 2 de diciembre de 2026 por Claude siguiendo `.claude/agents/revisor-adversarial.md`, leyendo `Admin.tsx` y `tareas.ts` contra esta spec. No se corrió como subagente aparte.

- **Importante · R13.** El candado de edición se toma en un `useEffect` que escribe `enEdicionPor` sin comprobar si otro administrador ya lo tiene (`Admin.tsx`, `marcar(yo)`). Lo único que lo evita es que el botón Editar está deshabilitado con los datos que la pantalla tenía. Si dos administradores abren Editar a la vez desde una vista vieja, los dos creen tener el candado y gana el último que guarda. No lo reproduje; sale de leer el código. Con `localStorage` el caso es raro, pero con base de datos se vuelve real.
- **Importante · alcance.** H-06 y R8 chocan con lo que pidió el cliente: el lugar «Otro» con texto libre.
- **Menor · R13.** El candado se libera en `pagehide`. Si el celular o el navegador se cierra a la fuerza, la tarea puede quedar «En edición» para siempre hasta que se recargue la pantalla del mismo administrador.
- **Menor.** `id: t${Date.now()}`: dos tareas creadas en el mismo milisegundo tendrían el mismo id. Con dos administradores en el mismo navegador es casi imposible, pero un id así no sirve con varios dispositivos.
- **Menor.** H-06.c, H-07.f y la edición guardada no tienen prueba en pantalla.
- Se intentó romper H-07.c con las franjas de disponibilidad: `estaDisponible` incluye la hora final (`<=`), así que una tarea que vence exactamente a las 23:00 sí sale para Mía. Es coherente con «de 14:00 a 23:00».

Revisión humana: pendiente de Justin.
