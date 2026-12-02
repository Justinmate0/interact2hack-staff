# E5 · Tablero de cumplimiento

Spec: `docs/specs/04-tablero-de-cumplimiento.md` · Prioridad: Must · Reglas: R22 a R24

## // H-13 · Ver el cumplimiento de un vistazo

Como administrador, quiero un tablero con las tareas por estado y prioridad, para saber qué atender primero.

- **H-13.a** DADO que entro como administrador, ENTONCES veo indicadores y grupos en este orden: vencidas, próximas a vencer, en ejecución, pendientes, sin asignar y completadas (R22).
- **H-13.b** DADO varias tareas en un grupo, ENTONCES van ordenadas por hora límite, la que vence antes primero.
- **H-13.c** DADO una tarea con menos de 1 hora para vencer, aunque esté pendiente, en ejecución o sin asignar, ENTONCES va en próximas a vencer (S-11).
- **H-13.d** DADO una tarea vencida sin responsables, ENTONCES sube arriba con la marca «Sin responsables» (S-15).
- **H-13.e** DADO tareas completadas, ENTONCES están en un grupo plegable al final y no se pueden borrar (R23).
- **H-13.f** DADO que toco una tarjeta, ENTONCES veo el detalle con pasos, observaciones del staff y quién la completó.

## // H-14 · Ver qué pasa en cada lugar

- **H-14.a** DADO que abro el mapa de zonas, ENTONCES veo cada lugar con sus tareas, sus estados y quién las tiene. No es ubicación en tiempo real (idea nuestra; el cliente la aprobó el 2 de diciembre).
