# E21 · Reportar un problema

Spec: `docs/specs/18-reportar-un-problema.md` · Prioridad: Should (pedido de Justin el 10-dic tras la investigación) · Origen: `/mnt/project-files/proyecto-final/investigacion-ux/informe-ux-apps-de-tareas.md`, punto 8 de la lista priorizada. Comentarios con hilo, foto de evidencia (R28) y plantillas quedan para después.

## // H-60 · Avisar de un problema

Como staff, quiero avisar al administrador de que algo está mal en mi tarea sin tener que llamar, para que lo resuelva mientras sigo.

- **H-60.a** DADO el detalle de una tarea que veo y no está completada, ENTONCES hay un botón «Reportar un problema» que abre un campo de texto (hasta 300 caracteres, con contador) y «Enviar aviso».
- **H-60.b** Enviar necesita conexión: sin ella el botón está desactivado y lo dice. El texto no puede quedar vacío.
- **H-60.c** Después de enviar veo en la tarea mi aviso («Avisaste: «…»») con la hora y si un administrador ya lo vio. El estado de la tarea no cambia.
- **H-60.d** Hasta 5 avisos sin ver por tarea y persona; el sexto dice que espere a que un administrador lo vea.
- **H-60.e** Solo el staff que ve la tarea puede reportar, y solo mientras no esté completada ni eliminada (lo comprueba la base de datos).

## // H-61 · Ver y atender los avisos

Como administrador, quiero ver los problemas que reporta el staff y marcarlos como vistos, para saber a qué ir primero.

- **H-61.a** Una tarea con avisos sin ver lleva la marca «Con problema» (icono y texto) en su tarjeta y aparece en «Necesita tu atención» con el texto del aviso.
- **H-61.b** El detalle de la tarea lista los avisos: quién, cuándo y el texto, con «Marcar como visto». Un aviso visto muestra quién lo vio y deja de contar.
- **H-61.c** Solo un administrador ve todos los avisos y los marca; el staff solo ve los suyos (lo hace cumplir la base de datos con RLS).
