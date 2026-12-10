# E20 · Seguir trabajando sin conexión

Spec: `docs/specs/17-sin-conexion.md` · Prioridad: Must (pedido de Justin el 10-dic tras la investigación) · Origen: `/mnt/project-files/proyecto-final/investigacion-ux/informe-ux-apps-de-tareas.md`, punto 7 de la lista priorizada («lo básico confiable: que funcione sin señal»).

## // H-58 · Marcar pasos y anotar sin señal

Como staff, quiero marcar pasos y escribir observaciones aunque se caiga el internet en el campus, para no perder el ritmo ni olvidarme de lo que hice.

- **H-58.a** DADO que no hay conexión, ENTONCES puedo marcar y desmarcar pasos y escribir observaciones con las mismas reglas que con conexión (R11, R12, R16, S-27). El cambio se ve al instante.
- **H-58.b** Lo que hago sin conexión queda guardado en este celular aunque cierre la app, y se envía solo, en el mismo orden, cuando vuelve la conexión o al abrir la app.
- **H-58.c** Mientras haya cambios sin enviar, arriba dice «N cambios por enviar» con icono y texto, junto al aviso de sin conexión. Con conexión, solo si tarda más de un momento («Enviando…» o «Se vuelve a intentar solo»).
- **H-58.d** Si al enviarlo el servidor no lo acepta (por ejemplo, la tarea venció o la tomó otra persona), sale un aviso con el motivo, ese cambio se descarta y la tarea se ve como está en el servidor.
- **H-58.e** Finalizar una tarea sigue necesitando conexión: el botón lo dice («Para finalizar necesitas conexión»).

## // H-59 · Abrir la app sin señal

Como staff, quiero abrir la app sin conexión y ver mis tareas como estaban la última vez.

- **H-59.a** La app se instala en el celular y abre sin conexión (la interfaz queda guardada en el celular).
- **H-59.b** Si no puede cargar los datos, muestra los últimos que cargó en este celular, con el aviso de sin conexión.
- **H-59.c** Al cerrar sesión (o si la cuenta se desactiva) se borran los datos y cambios guardados de esa cuenta en el celular. Si quedan cambios sin enviar, cerrar sesión pide confirmación.
- **H-59.d** Sin red, aunque la sesión guardada haya vencido, la app abre con la copia de esa cuenta; al volver la red renueva la sesión y envía lo pendiente.
