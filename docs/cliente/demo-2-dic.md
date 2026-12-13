# Demo del 2 de diciembre · lo que dijo el cliente

Presentación del prototipo al cliente en clase (miércoles 2 de diciembre de 2026). Este registro sale de la transcripción del audio de la demo, no de apuntes en vivo. El cliente fue el profesor. La transcripción no marca quién habla en cada línea y en algunos tramos el audio se corta, así que lo dudoso se dejó como pregunta abierta. Justin lo revisó antes de entregar.

## // Lo que aprobó

- **Tablero con grupos desplegables** (sin asignar, pendientes, en ejecución, vencidas, completadas). «Eso está chévere, me gusta.»
- **Crear y editar tareas** con título, lugar, fecha, pasos y responsables. Sobre el calendario: «eso está bueno».
- **Tarea urgente abierta a todo el staff.** Se mostró en la edición y no hubo objeción.
- **Los pasos marcados se guardan en progreso**, en la base de datos, al hacer clic (S-08).
- **Mapa de zonas** (idea nuestra): «eso está bueno», y también poder agregar un lugar desde ahí para la lista de lugares de la tarea. Dejó de estar «por confirmar».
- **Tema claro, oscuro y automático.**
- **El administrador define la disponibilidad del staff**, no cada estudiante: «creo que está bien que el administrador defina los horarios».
- **Tarea vencida** (S-02): el estudiante la ve como vencida pero no puede completarla. El administrador puede comunicarle y volver a abrirla.
- **Tarea en ejecución** (R12): no se edita. Si no, «sería un relajo» con la ventana de quien la tiene abierta.
- **Tarea en ejecución vista por otro responsable** (S-12): aparece «en ejecución» con el nombre de quien la hace, en modo solo lectura, sin marcar pasos ni guardar, como ya se ve en las vencidas.
- **Cambia la disponibilidad de alguien con tareas asignadas** (R6): la tarea se queda con esa persona. Para eso se puede asignar a varios, por si uno no puede.
- **Contacto del staff fuera de la herramienta:** hay un grupo de WhatsApp. Ahí se pueden hacer encuestas de quién está cada día y el administrador lo registra en la herramienta.
- **Cuántos usan la herramienta a la vez:** «no van a ser más de 10». No hay que diseñar para 50.

## // Lo que pidió cambiar

| Id | Pedido | Reglas o supuestos que toca |
| --- | --- | --- |
| C-01 | Poner un borde a los desplegables y tarjetas para que parezcan botón y se note que se pueden tocar. | DESIGN.md (Tarjeta de tarea, grupo plegable) |
| C-02 | En el lugar, agregar la opción «Otro» y que al elegirla se escriba el nombre, por si surge un lugar que no está en la lista (por ejemplo una entrada principal). | R8: hoy el lugar solo se escoge de la lista |
| C-03 | Agregar un buscador al elegir responsables, porque la lista del staff puede crecer. | R7, R5 |
| C-04 | Agregar un campo de texto opcional de observaciones adicionales en la tarea, para una indicación extra que no sea un paso. | R7, R15 |
| C-05 | Ver quién está disponible por fecha: elegir un día, por ejemplo «lunes 3», y que salgan los del día, ordenados por su disponibilidad. Tal vez con una vista «en general» y otra por día. | R5, R6, pantalla Equipo |
| C-06 | Cuando una tarea ya empezó antes de vencer y llega la hora límite, dejar que el estudiante la termine. Para eso, una pestaña nueva de tareas **atrasadas** que se ven como vencidas pero se pueden completar si se empezaron a tiempo. | S-03 y S-19: el PRD decía que al vencer pasa a vencida y libera al estudiante. Queda en conflicto |
| C-07 | Si el administrador quiere, poder **reabrir** una tarea completada que quedó mal hecha, para aclarar instrucciones y reenviarla. | S-16 y R14: el PRD decía que la completada es definitiva |
| C-08 | **No borrar usuarios.** Cambiarles un campo `activo` de 1 a 0. Así sus tareas quedan guardadas y la base de datos no da error por relaciones. | S-06, S-24, R23 |
| C-09 | Aviso al administrador de quiénes están disponibles hoy o ese día, para saber quiénes están en el evento. | R5 |
| C-10 | Perfil con más opciones, como cambiar el nombre y una fotografía. Justin lo confirmó el 3 de diciembre. | R2, S-18 |

## // Preguntas que quedaron respondidas

| Pregunta del PRD | Respuesta | Estado |
| --- | --- | --- |
| ¿Una tarea vencida se puede completar tarde? (S-02) | No. El administrador cambia la fecha y la vuelve a abrir. El estudiante la ve vencida. | Respondida |
| ¿Qué pasa si vence mientras alguien la ejecuta? (S-03) | Si ya la había empezado, que la pueda terminar. Ver C-06. | Respondida, cambia el PRD |
| ¿Se reabre una completada si quedó mal? (S-16) | Sí, el administrador puede reabrirla. Ver C-07. | Respondida, cambia el PRD |
| ¿Qué pasa con las tareas si se elimina un usuario? (S-06, S-24) | No se elimina: se desactiva con un campo. Las tareas se quedan. Ver C-08. | Respondida, cambia el PRD |
| ¿Cómo se reduce el equipo de una tarea en ejecución bloqueada? | No se puede editar en ejecución. Para reducir hay que esperar. | Respondida, confirma R12 |
| ¿Qué pasa con las tareas si cambia la disponibilidad? (R6) | Se quedan con el estudiante. | Respondida |
| ¿Los demás responsables ven la tarea bloqueada con el nombre? (S-12) | Sí, en solo lectura. | Respondida |
| ¿Cuántos estudiantes a la vez? | Hasta 10. | Respondida |
| ¿Qué datos necesita cada tarea? | Los que ya tiene más un campo de observaciones adicionales (C-04). | Respondida |

## // Preguntas que siguen abiertas

- **Estudiante que deja una tarea a medias** (S-19): el cliente habló de «incompleta» pero no decidió cómo se libera antes de vencer. Lo único firme es que, si empezó antes de vencer, puede terminarla (C-06). Propuesta nuestra, no respuesta del cliente: la tarea sigue en ejecución hasta que venza (como dice S-19) y el administrador tiene un botón «Liberar» que la devuelve a pendiente conservando los pasos ya marcados. Se pregunta en la presentación del 14 de diciembre.
- **Pestaña de atrasadas** (C-06): ¿cuánto tiempo puede seguir abierta una tarea atrasada y quién la cierra si nadie la termina?
- **Reabrir una completada** (C-07): ¿vuelve con los pasos desmarcados o conserva lo marcado? ¿Con el mismo responsable?
- **«Otro» en el lugar** (C-02): ¿el lugar nuevo queda guardado en la lista o solo vale para esa tarea?
- **Lista de lugares oficial:** el cliente dijo que pasaría la lista después. Hoy tenemos cinco lugares de ejemplo.
- **Mapa:** ¿plano esquemático de bloques o un mapa real del campus en 2D o 3D? El cliente sugirió una herramienta web que exporta un área del mapa en 3D o 2D. Falta decidir.
- **Cómo se unen los estudiantes a un día** (C-05): ¿el administrador carga lo que sale de la encuesta de WhatsApp o cada estudiante marca su disponibilidad?
- **Medidas de éxito con cifra** (S-10): sigue sin respuesta.
- **Pago de algún servicio:** el cliente dijo que sería solo por un mes. No se resolvió.

## // Cómo se resolvió cada pedido

Cada pedido pasó al PRD como decisión (id N-xx o supuesto S-xx) antes de su spec. Estado al 13 de diciembre, con la app publicada en Vercel.

| Id | Resuelto en | Cómo |
| --- | --- | --- |
| C-01 | Spec 06 (H-20) | Borde en desplegables y tarjetas. |
| C-02 | Spec 06 (H-21), R8 y S-26 | Opción «Otro» con nombre escrito; el lugar nuevo queda en la lista. |
| C-03 | Spec 06 (H-22), R5 | Buscador al elegir responsables. |
| C-04 | Spec 06 (H-23), R7 | Campo opcional de indicaciones adicionales. |
| C-05 | Spec 08 (H-26), R31 y S-29 | Selector de día y lista «Disponibles ese día». |
| C-06 | Spec 07 (H-24), S-03 y S-27 | Tareas atrasadas que se pueden terminar si se empezaron a tiempo. |
| C-07 | Spec 07 (H-25), R30 y S-28 | El administrador reabre una completada con fecha nueva. |
| C-08 | Spec 08 (H-27), R23 | Usuarios se desactivan y se reactivan; nunca se borran. |
| C-09 | Spec 08 (H-26) | Tarjeta «Hoy en el evento» en el tablero. |
| C-10 | Spec 08 (H-28), S-18 | Cada usuario cambia su nombre y su foto. |

## // Qué cambia en el PRD

Los pedidos que chocaban con reglas escritas ya están en el PRD como decisiones:

- C-02 contra R8: R8 incluye «Otro» (S-26).
- C-06 contra S-03 y S-19: S-03 pasa a confirmado y S-27 define la atrasada.
- C-07 contra S-16 y R14: S-16 pasa a confirmado y R30 y S-28 definen reabrir.
- C-08 contra R23, S-06 y S-24: R23 desactiva en lugar de borrar.
- C-10 contra R2 y S-18: cada usuario cambia nombre y foto.

Las preguntas de la sección anterior que siguen abiertas se resolvieron con el supuesto escrito en el PRD (S-19, S-26 a S-29) porque no hubo más sesiones con el cliente. Siguen marcadas como supuesto en el PRD; la presentación del 14 de diciembre es la última oportunidad de confirmarlas.

## // Decisiones del equipo sin el cliente (10-dic)

El 10-dic Justin informó que ya no hay más sesiones con el cliente, así que el equipo decide lo que queda. Lo que choca con una respuesta del cliente se anota aquí:

- **Prioridad de las tareas** (spec 16): en P-09 el cliente dijo que todas tienen la misma prioridad (R18). Se agrega una prioridad alta, normal o baja que solo marca y filtra; el staff las sigue haciendo en el orden que quiera y el orden por urgencia (R22) no cambia. Queda en el PRD como S-33.
- **Trabajo sin conexión** (spec 17): en el PRD (R27, S-21) no se guardaba nada sin conexión. Se cambia: el staff marca pasos y anota sin señal, con el aviso «N cambios por enviar», y se envían al volver. Queda en el PRD como S-34.
- **Reportar un problema** (spec 18): el cliente descartó el chat (§5). Se agrega un aviso de una sola vía del staff al administrador, con «Visto», sin respuestas ni hilo. Queda en el PRD como R32 y S-35.
