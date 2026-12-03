# E3 · Tareas y asignación

Spec: `docs/specs/02-crear-y-asignar-tarea.md` · Prioridad: Must · Reglas: R7, R9, R12, R13, R17, R20, R29

## // H-07 · Crear una tarea con checklist, lugar y vencimiento

Como administrador, quiero crear una tarea con sus pasos, lugar y hora límite y asignarla a uno o varios estudiantes, para que el staff sepa qué hacer y hasta cuándo.

- **H-07.a** DADO que creo una tarea, CUANDO dejo el título vacío, ENTONCES no se guarda (R7, S-13).
- **H-07.b** DADO que completo título, lugar, vencimiento y al menos un paso, CUANDO guardo, ENTONCES la tarea aparece en el tablero y avisa «Tarea creada».
- **H-07.c** DADO que elijo responsables, ENTONCES solo salen los estudiantes disponibles a la hora en que vence la tarea (R5, S-14).
- **H-07.d** DADO que no elijo responsables, ENTONCES la tarea se guarda como no asignada (R7, R9).
- **H-07.e** DADO que marco la tarea como urgente sin responsables, ENTONCES queda abierta a todo el staff disponible y se ve como pendiente (R17, S-20).
- **H-07.f** DADO que asigno a un estudiante que ya tiene otra tarea que vence a la misma hora, ENTONCES la pantalla me avisa, pero me deja guardar (R29, S-05).

## // H-08 · Editar y eliminar una tarea

- **H-08.a** DADO una tarea pendiente o no asignada, CUANDO la edito, ENTONCES cambia título, lugar, fecha, pasos o responsables.
- **H-08.b** DADO una tarea en ejecución, ENTONCES no se puede editar ni eliminar y se explica por qué (R12).
- **H-08.c** DADO una tarea completada, ENTONCES no se edita ni se elimina: queda como registro (R23).
- **H-08.d** DADO que otro administrador la está editando, ENTONCES veo «En edición por [nombre]» y solo puedo verla (R13).
- **H-08.e** DADO que elimino una tarea que se puede eliminar, ENTONCES se oculta del tablero pero no se pierde (S-06).

## // H-09 · Reasignar una tarea vencida

- **H-09.a** DADO una tarea vencida, CUANDO un administrador le cambia la fecha o los responsables, ENTONCES vuelve a pendiente si queda con responsables, o a no asignada si no, y conserva los pasos marcados (R20, S-22).
