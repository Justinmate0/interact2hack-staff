# E17 · Rediseño tipo ClickUp, más simple: filtros por estado y recorrido guiado

Spec: `docs/specs/14-rediseno-y-recorrido.md` · Prioridad: Must (pedido de Justin el 10-dic) · Origen: Justin dijo que ya no hay más sesiones con el cliente y que decidimos nosotros, con ClickUp como referencia y sin sus partes confusas.

## // H-48 · Interfaz limpia, sin notas internas

- **H-48.a** DADO cualquier pantalla, ENTONCES no aparece «Por confirmar con el cliente» ni códigos internos entre paréntesis (R4, S-18, R26…). Las explicaciones quedan en palabras.

## // H-49 · Filtrar el tablero por estado con un toque

Como administrador, quiero ver de un vistazo cuántas tareas hay en cada estado y abrir solo las de uno.

- **H-49.a** DADO el tablero, ENTONCES en lugar de los grupos desplegables hay una fila de tarjetas de estado (Vencidas, Atrasadas, Próximas a vencer, En ejecución, Pendientes, Sin asignar, Completadas), cada una con su color, su icono, su número y su nombre, más una tarjeta «Mostrar todas». Solo salen los estados con tareas.
- **H-49.b** CUANDO toco una tarjeta de estado, ENTONCES abajo quedan solo esas tareas, con su título; la tarjeta queda marcada (`aria-pressed`). CUANDO toco «Mostrar todas», ENTONCES salen todas agrupadas por estado, cada grupo con su título.
- **H-49.c** Tocar un indicador del panel negro filtra por ese estado.
- **H-49.d** Si el filtro elegido se queda sin tareas, se vuelve a «Mostrar todas».

## // H-50 · Filtros del staff con color

- **H-50.a** DADO «Mis tareas», ENTONCES cada filtro lleva el icono y el color de su estado además del nombre y el número; «Todas» se llama «Mostrar todas».

## // H-51 · Recorrido guiado la primera vez

Como persona nueva, quiero que la app me muestre dónde está cada cosa.

- **H-51.a** DADO que entro por primera vez en este dispositivo, ENTONCES la pantalla se oscurece salvo una parte iluminada, con una tarjeta que explica qué es, «Paso N de M», «Siguiente» y «Saltar».
- **H-51.b** Staff: tarjeta «Ahora», filtros, una tarea, barra inferior y Ayuda. Administrador: «Necesita tu atención», estados del tablero, botón de crear, barra inferior y Ayuda. Si una parte no está en pantalla, ese paso se salta.
- **H-51.c** Escape o «Saltar» lo cierra; al terminar o saltar no vuelve a salir. «Ver la guía otra vez» en Perfil y en Ayuda lo repite.
- **H-51.d** El foco va a la tarjeta del recorrido y el resto de la pantalla no se puede tocar mientras está abierto. Con movimiento reducido, el foco salta sin animación.
