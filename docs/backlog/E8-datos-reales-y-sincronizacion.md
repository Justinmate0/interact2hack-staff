# E8 · Datos reales y sincronización

Spec: `05-conectar-supabase` · Prioridad: Must · Reglas: R1 a R4, R11, R12, R13, R16, R24 · Deuda que cierra: D-01, D-02, D-08

El prototipo guardaba todo en el navegador. Para el evento, el staff y los administradores usan celulares distintos y tienen que ver lo mismo. Esta épica no cambia lo que hace la app: cambia dónde viven los datos y quién hace cumplir las reglas.

## // H-17 · Ver lo mismo desde cualquier dispositivo

Como administrador quiero que lo que crea o cambia desde mi computadora lo vea el staff en su celular, para que la herramienta sirva el día del evento.

- **H-17.a** DADO que un administrador crea una tarea en un dispositivo, CUANDO el estudiante asignado abre la app en otro, ENTONCES la ve sin recargar la página (en vivo).
- **H-17.b** DADO que un estudiante marca un paso en su celular, ENTONCES el tablero del administrador cambia el estado a «En ejecución» sin recargar.
- **H-17.c** DADO que la base de datos rechaza un cambio (por ejemplo, otro estudiante empezó la tarea primero), ENTONCES la app muestra el motivo en español y vuelve a mostrar los datos reales.

## // H-18 · Entrar con una cuenta real

Como persona del staff quiero entrar con mi correo y una contraseña que nadie más puede leer.

- **H-18.a** DADO que tengo una cuenta activa, CUANDO entro con mi correo y contraseña, ENTONCES entro, y al volver a abrir la app sigo dentro hasta que cierre sesión.
- **H-18.b** DADO que un administrador desactivó mi cuenta, CUANDO intento entrar o ya estaba dentro, ENTONCES no veo ninguna tarea y la app me saca con un mensaje.
- **H-18.c** DADO que olvidé mi contraseña, CUANDO pido el enlace, ENTONCES el servicio de acceso manda el correo de recuperación y, al abrirlo, la app me pide la contraseña nueva (R4).
- **H-18.d** DADO que un administrador crea un usuario, ENTONCES la contraseña se guarda cifrada en el servicio de acceso y la clave secreta del servidor nunca llega al navegador (R2, R4).

## // H-19 · Que las reglas no dependan de la pantalla

Como cliente quiero que nadie pueda saltarse las reglas abriendo las herramientas del navegador.

- **H-19.a** DADO que soy staff, CUANDO pido a la base de datos todas las tareas, ENTONCES solo recibo las mías y las urgentes abiertas (R24).
- **H-19.b** DADO que soy staff, CUANDO intento cambiar una tarea o un usuario directamente, ENTONCES la base de datos lo rechaza (R2, R12).
- **H-19.c** DADO que otro administrador tiene la tarea en edición, CUANDO intento editarla, ENTONCES la base de datos no me deja tomarla. Si la dejó abierta más de 10 minutos sin guardar, el candado vence solo (R13).
- **H-19.d** DADO que ya tengo una tarea en ejecución, CUANDO marco un paso de otra, ENTONCES la base de datos lo rechaza aunque la pantalla no lo haya impedido (R11).
