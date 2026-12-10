# E12 · Mapa 3D del campus (idea nuestra)

Spec: `docs/specs/09-mapa-3d-del-campus.md` · Prioridad: Could (idea nuestra, por confirmar con el cliente) · Origen: PRD §8 «Idea nuestra», S-30

## // H-29 · Ver el evento sobre el campus en 3D

Como administrador, quiero ver en un mapa 3D del campus dónde está cada lugar y cómo van sus tareas, para saber de un vistazo dónde hay problemas.

- **H-29.a** DADO la pantalla Mapa, ENTONCES se ve el campus de la USFQ en Cumbayá inclinado, con los edificios en 3D (datos de OpenStreetMap), sin pedir una clave ni pagar.
- **H-29.b** DADO un lugar ubicado, ENTONCES tiene un marcador con su nombre, la cantidad de tareas activas y el estado más urgente con icono y texto («1 vencida», «2 en ejecución», «Sin tareas»); nunca solo color.
- **H-29.c** DADO que cambia una tarea en cualquier dispositivo, ENTONCES el marcador se actualiza sin recargar (H-17).
- **H-29.d** DADO un marcador, CUANDO lo toco, ENTONCES se abre la Hoja con las tareas de ese lugar, igual que en la vista de lista.
- **H-29.e** DADO el mapa, ENTONCES no muestra la ubicación de ninguna persona ni pide permiso de GPS.

## // H-30 · Ubicar los lugares en el mapa

Como administrador, quiero poner cada lugar en su sitio del campus, porque la lista oficial de lugares todavía no existe.

- **H-30.a** DADO lugares sin ubicar, ENTONCES el mapa los lista debajo como «Sin ubicar en el mapa», cada uno con el botón «Ubicar».
- **H-30.b** DADO que toco «Ubicar» en un lugar, CUANDO toco un punto del mapa, ENTONCES el lugar queda ahí para todos los administradores, en vivo.
- **H-30.c** DADO un punto fuera del campus (a más de 1,5 km del centro), ENTONCES se rechaza con el motivo escrito, en la pantalla y en la base de datos.
- **H-30.d** DADO un lugar ya ubicado, ENTONCES lo puedo mover con «Mover en el mapa» o quitarlo del mapa con «Quitar del mapa».
- **H-30.e** DADO un usuario staff, ENTONCES la base de datos no le deja ubicar lugares.

## // H-31 · Que el mapa nunca deje al administrador sin información

- **H-31.a** DADO la pantalla Mapa, ENTONCES hay un selector «Mapa 3D» o «Lista»; la lista es la vista de tarjetas de siempre y sirve para lectores de pantalla.
- **H-31.b** DADO un dispositivo sin WebGL o un mapa base que no carga, ENTONCES se muestra la lista con un aviso que explica por qué.
- **H-31.c** DADO «reducir movimiento», ENTONCES la cámara no vuela entre lugares: salta.
- **H-31.d** El código del mapa (MapLibre) se descarga solo al abrir la vista 3D, para que el resto de la app cargue igual de rápido.
