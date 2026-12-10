# E9 · Ajustes pedidos por el cliente en la demo del 2 de diciembre

Spec: `docs/specs/06-ajustes-de-formulario.md` · Prioridad: Must · Reglas: R7, R8, R5 · Origen: N-13 a N-16 y S-26

## // H-20 · Tarjetas y desplegables que parecen botón (C-01, N-13)

Como administrador o staff, quiero que las tarjetas y los grupos desplegables tengan un borde marcado, para saber que se pueden tocar.

- **H-20.a** DADO el tablero o la lista del staff, ENTONCES cada tarjeta tocable y cada encabezado de grupo plegable tiene borde `--color-borde-control` (el mismo de los controles), no el borde suave decorativo.
- **H-20.b** DADO el tema oscuro, ENTONCES el borde se ve igual de marcado (usa el token del tema).
- **H-20.c** DADO una tarjeta vencida, ENTONCES conserva su borde izquierdo de estado además del borde marcado.

## // H-21 · Escribir un lugar que no está en la lista (C-02, N-14, S-26)

Como administrador, quiero escribir el nombre de un lugar nuevo al crear una tarea, para no frenarme cuando surge uno que no está en la lista.

- **H-21.a** DADO el selector de lugar, ENTONCES la última opción es «Otro».
- **H-21.b** DADO que elijo «Otro», ENTONCES aparece un campo para escribir el nombre y no se puede guardar vacío.
- **H-21.c** DADO que escribo un nombre que ya existe (sin importar mayúsculas ni espacios de más), ENTONCES la tarea usa el lugar existente y no se duplica la lista.
- **H-21.d** DADO que escribo un nombre nuevo, CUANDO guardo la tarea, ENTONCES el lugar queda en la lista para las tareas siguientes (S-26).
- **H-21.e** DADO un nombre de más de 60 caracteres, ENTONCES no se guarda y se explica por qué.
- **H-21.f** DADO un usuario staff, ENTONCES la base de datos no le deja crear lugares (solo un administrador, R1).

## // H-22 · Buscar responsables por nombre (C-03, N-15)

Como administrador, quiero un buscador al elegir responsables, para encontrar rápido a alguien cuando la lista crece.

- **H-22.a** DADO la lista de responsables, ENTONCES arriba hay un campo «Buscar por nombre».
- **H-22.b** DADO que escribo parte de un nombre, ENTONCES solo salen quienes lo contienen, sin importar mayúsculas ni tildes («mia» encuentra «Mía»).
- **H-22.c** DADO que ya había elegido a alguien y la búsqueda lo oculta, ENTONCES sigue elegido y se cuenta en «N elegidos».
- **H-22.d** DADO que la búsqueda no encuentra a nadie, ENTONCES dice «Nadie coincide con la búsqueda» y no «Nadie está disponible».

## // H-23 · Indicaciones adicionales en la tarea (C-04, N-16)

Como administrador, quiero escribir una indicación extra que no sea un paso, para dar contexto al staff.

- **H-23.a** DADO el formulario de tarea, ENTONCES hay un campo opcional «Indicaciones adicionales».
- **H-23.b** DADO que lo dejo vacío, ENTONCES la tarea se guarda igual y no muestra nada.
- **H-23.c** DADO que lo lleno, ENTONCES el staff lo ve en el detalle de la tarea, arriba de los pasos, y el administrador en su detalle.
- **H-23.d** DADO más de 1000 caracteres, ENTONCES no se guarda y se explica por qué.
- **H-23.e** DADO que son las indicaciones del administrador y las observaciones del staff, ENTONCES son dos campos distintos con etiquetas distintas (R15).
