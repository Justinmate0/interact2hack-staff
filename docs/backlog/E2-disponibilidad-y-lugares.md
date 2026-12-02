# E2 · Disponibilidad y lugares

Spec: `docs/specs/02-crear-y-asignar-tarea.md` · Prioridad: Must · Reglas: R5, R6, R8

## // H-05 · Definir cuándo está disponible cada estudiante

Como administrador, quiero definir los días y el rango de horas de cada estudiante del staff, para asignar solo a quien está.

- **H-05.a** DADO que creo o edito a un estudiante, CUANDO pongo un rango de horas por día, ENTONCES queda guardado y el perfil del estudiante lo muestra en una línea (R5, S-25).
- **H-05.b** DADO un estudiante sin rango en un día, ENTONCES no está disponible ese día.
- **H-05.c** DADO que un estudiante avisa que no puede asistir, CUANDO cambio su disponibilidad, ENTONCES deja de aparecer para tareas que vencen en ese horario (R6).

## // H-06 · Elegir el lugar de una lista

Como administrador, quiero escoger el lugar de una lista y poder agregar más, para no escribir el lugar mal.

- **H-06.a** DADO que creo una tarea, ENTONCES el lugar se escoge de una lista que parte con Casa Blanca, Salón Azul, Patio del Da Vinci, Teatro Calderón de la Barca y Teatro Shakespeare (R8).
- **H-06.b** DADO que agrego un lugar nuevo, CUANDO el nombre está vacío o ya existe (sin importar mayúsculas), ENTONCES no se agrega y se dice por qué.
- **H-06.c** DADO que agrego un lugar válido, ENTONCES aparece en la lista de las tareas.
