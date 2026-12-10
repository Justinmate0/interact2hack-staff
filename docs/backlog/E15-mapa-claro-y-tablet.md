# E15 · Mapa más claro y todo cómodo en tablet y celular

Spec: `docs/specs/12-mapa-claro-y-tablet.md` · Prioridad: Must (pedido de Justin el 9-dic: «el mapa me gustaría más entendible, que sea igual, y todo súper responsivo para iPad/tablet y celular») · Origen: DESIGN §6, §7.19, S-30

## // H-41 · Entender el mapa sin explicación

Como administrador, quiero saber qué significa cada color del mapa y ver de un vistazo qué lugar necesita atención.

- **H-41.a** DADO el mapa 3D, ENTONCES debajo hay una leyenda «Qué significa cada color» con cada color, su icono y su nombre (Vencida, Por vencer o atrasada, En ejecución, Pendiente, Sin asignar, Todo completado).
- **H-41.b** DADO el mapa 3D, ENTONCES debajo hay una lista «Lugares», ordenada del más urgente al menos urgente, con el estado más urgente en texto («1 vencida»), el nombre y las tareas activas.
- **H-41.c** DADO un lugar de esa lista, CUANDO toco la fila, ENTONCES se abren sus tareas; CUANDO toco «Ver», ENTONCES el mapa vuela hasta su marcador y lo resalta. Si no está ubicado, en vez de «Ver» la fila ofrece «Ubicar».
- **H-41.d** Un marcador con el foco o resaltado queda encima de los demás y su nombre largo se lee en dos líneas en vez de cortarse.

## // H-42 · La vista «Lista» habla con palabras

- **H-42.a** DADO la vista «Lista», ENTONCES cada lugar dice cuántas tareas tiene en cada estado con texto («2 vencidas · 2 pendientes»), no solo con números.
- **H-42.b** El borde izquierdo de cada lugar toma el color de su estado más urgente y los lugares van del más urgente al menos urgente.
- **H-42.c** La leyenda de la lista se lee en una fila y explica el punto que late (alguien ejecutando).

## // H-43 · Tablet y celular

- **H-43.a** DADO una tablet en vertical (641 a 1023 px), CUANDO abro una tarea, ENTONCES el detalle ocupa toda la pantalla con el contenido centrado, sin que se asome la lista de atrás.
- **H-43.b** DADO una tablet en horizontal (1024 px o más), ENTONCES el menú va al costado y el detalle sale como panel a la derecha sobre un fondo que oscurece la lista; tocar el fondo lo cierra.
- **H-43.c** DADO cualquier ancho entre 360 y 1366 px, en vertical u horizontal, ENTONCES no hay desplazamiento horizontal y todo control mide 44 px o más.
- **H-43.d** DADO un celular en horizontal, ENTONCES las hojas no tapan su propio botón principal y se pueden desplazar.
