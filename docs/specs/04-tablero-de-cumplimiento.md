# Spec 04 · Tablero de cumplimiento

Rama: `spec/04-tablero-de-cumplimiento` · Backlog: `docs/backlog/E5-tablero-de-cumplimiento.md` · Épica E5 (Must) y H-14 (mapa de zonas, idea nuestra)

## // Historia

Como administrador quiero un tablero con las tareas por estado y prioridad, para saber de un vistazo cuáles están por vencer, vencidas y completadas.

## // Reglas del PRD que cubre

R19 (por vencer), R22 (orden del tablero, S-11, S-15), R23 (completadas archivadas, S-06), R24 (el administrador ve todo, S-23). El mapa de zonas no es una regla del PRD: es una idea nuestra que el cliente aprobó el 2 de diciembre.

## // Criterios

H-13.a a H-13.f y H-14.a del backlog.

## // Pantallas

| Pantalla | Wireframe | Captura |
| --- | --- | --- |
| Tablero | `wireframes/01-tablero.svg` | `capturas/01-tablero.png`, `02-detalle-vencida.png`, `03-completadas-desplegadas.png`, `05-tablero-escritorio.png` |
| Mapa de zonas | `wireframes/02-mapa.svg` | `capturas/04-mapa-de-zonas.png` |

Componentes de `DESIGN.md`: Panel de indicadores, Grupo plegable, Tarjeta de tarea, Insignia de estado, Marca «Sin responsables», Barra inferior con botón Crear.

## // Archivos

| Archivo | Qué hace |
| --- | --- |
| `src/dominio/tareas.ts` | `gruposTablero`, `grupoDe`, `ORDEN_GRUPOS`, `esPorVencer` |
| `src/dominio/tareas.test.ts` | Pruebas del orden, el límite de 1 hora y el grupo de por vencer |
| `src/pantallas/Admin.tsx` | Tablero, indicadores, detalle de tarjeta |
| `src/pantallas/TarjetaAdmin.tsx` | Tarjeta de tarea con estado, responsables y marcas |
| `src/componentes/Plegable.tsx` | Grupo que se pliega |
| `src/pantallas/Mapa.tsx` | Plano de zonas con tareas y personas por lugar |

## // Verificación

1. `npm test`.
2. Playwright a 390 px y a 1280 px como Carla: abrir el tablero, comprobar el orden de los grupos leyendo el texto de la pantalla, abrir el detalle de una vencida, desplegar Completadas, abrir el mapa.
3. Capturas comparadas con el wireframe.

## // Resultados

Corrido el 2 de diciembre de 2026. `npm test` 36 de 36, `npm run build` sin errores.

| Criterio | Cómo se comprobó | Resultado |
| --- | --- | --- |
| H-13.a | Playwright: los grupos salen en el orden vencidas, próximas a vencer, en ejecución, pendientes, sin asignar, completadas | Cumple |
| H-13.b | Prueba unitaria («ordena por hora límite dentro del grupo») | Cumple en dominio |
| H-13.c | Prueba unitaria (una sin asignar a 30 min va en próximas a vencer). En la captura, «Armar el registro de asistentes» (pendiente, faltan 40 min) está en Próximas a vencer | Cumple |
| H-13.d | La captura muestra «Sin responsables» en la tarea sin asignar. Una vencida sin responsables no está en los datos de ejemplo y no se probó | Parcial |
| H-13.e | La captura muestra Completadas plegado al final y otra con el grupo desplegado. No se intentó borrar una completada en pantalla; sí hay prueba unitaria de `puedeEliminar` | Cumple |
| H-13.f | La captura del detalle de una vencida muestra pasos y opciones para cambiar fecha o reasignar. Observaciones del staff y «quién la completó» no se verificaron en el detalle | Parcial |
| H-14.a | Playwright: el mapa lista los lugares y aclara que no es ubicación en tiempo real | Cumple |

Diferencias con el wireframe:
- El panel de indicadores real es negro con cifras y barra de progreso; el wireframe solo marca el bloque.
- El mapa real no es la rejilla de dos columnas del wireframe: es un plano de bloques de distinto tamaño, con insignias de estado por lugar, avatares de las personas y una leyenda abajo. El wireframe no lo anticipó; manda la app, que sigue `DESIGN.md`.
- En la captura de página completa la barra inferior flotante queda a mitad del tablero. Es un efecto de la captura completa, no de la app (la barra va fija abajo).
- En escritorio el menú pasa a ser lateral; hay captura (`05-tablero-escritorio.png`) sin wireframe propio.

## // Pendientes

- Pedidos del cliente del 2 de diciembre: borde en las tarjetas (C-01), pestaña de atrasadas (C-06), ver quién está disponible hoy (C-09) y decidir entre plano esquemático o mapa real en 2D o 3D. Ver `docs/cliente/demo-2-dic.md`.
- Probar H-13.d con una vencida sin responsables y H-13.f completo.
- El mapa de zonas ya no es «por confirmar»: el cliente lo aprobó. Falta pasarlo al PRD como regla con id.

## // Revisión adversarial

Hecha el 2 de diciembre de 2026 por Claude siguiendo `.claude/agents/revisor-adversarial.md`, leyendo `tareas.ts` y `Admin.tsx` contra esta spec. No se corrió como subagente aparte.

- **Importante · datos de ejemplo.** El tablero se probó con 7 tareas y diez personas como máximo (lo que dijo el cliente). No se probó con una lista larga ni con 0 tareas: no se vio el estado vacío de un grupo ni el rendimiento.
- **Importante · honestidad de la captura.** H-13.d y H-13.f se cumplen solo en parte según lo observado. Esta spec no los da por cumplidos.
- **Menor · S-11.** `esPorVencer` excluye completadas y vencidas, y `grupoDe` pone por vencer antes que en ejecución. Un tablero con una tarea en ejecución a 30 minutos la muestra en Próximas a vencer y no en En ejecución. Coincide con S-11 pero el cliente no lo ha confirmado.
- **Menor.** `gruposTablero` ordena por `vence.localeCompare`: funciona porque todas las fechas son ISO en UTC. Una fecha en otro formato rompería el orden. Hoy no hay otra.
- **Menor · mapa.** El mapa muestra el nombre de cada persona y su tarea por lugar; el aviso dice que no es ubicación en tiempo real, pero una persona podría leerlo como tal. Lo aclara el texto, no el diseño.

Revisión humana: pendiente de Justin.
