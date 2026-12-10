# E19 · Prioridad, búsqueda, «Mi día» y cómo llegar

Spec: `docs/specs/16-prioridad-busqueda-mi-dia.md` · Prioridad: Must (pedido de Justin el 10-dic tras la investigación) · Origen: `/mnt/project-files/proyecto-final/investigacion-ux/informe-ux-apps-de-tareas.md`, puntos 1 a 4 de la lista priorizada.

## // H-54 · Prioridad alta

Como administrador, quiero marcar una tarea como de prioridad alta para que el staff note cuál importa más, sin obligarlo a un orden (R18 con S-33).

- **H-54.a** DADO el formulario de tarea, ENTONCES hay un selector «Prioridad» con Alta, Normal (por defecto) y Baja.
- **H-54.b** DADO una tarea de prioridad alta, ENTONCES su tarjeta y su detalle llevan la marca «Prioridad alta» con icono y texto. Normal no lleva marca; Baja lleva «Prioridad baja» en el detalle.
- **H-54.c** El orden de las listas no cambia (sigue R22: por vencimiento). La prioridad se filtra, no reordena.
- **H-54.d** La base de datos guarda la prioridad y solo un administrador la cambia (misma función que guarda la tarea).

## // H-55 · Buscar

- **H-55.a** DADO el tablero o «Mis tareas», ENTONCES hay un buscador que filtra por título, lugar o nombre de un responsable, sin importar mayúsculas ni tildes.
- **H-55.b** Con texto en el buscador, la lista muestra «N resultados» y un botón para borrar la búsqueda; sin resultados dice «Nada coincide con "…"».
- **H-55.c** El buscador se combina con los filtros de estado: si el filtro elegido no tiene resultados, se mantiene y dice «Nada coincide con "…"».

## // H-56 · «Mi día» del staff

- **H-56.a** DADO «Mis tareas» con «Mostrar todas», ENTONCES las tareas se agrupan por tiempo: «Vencidas y atrasadas», «En la próxima hora», «Hoy» y «Más adelante», cada grupo con su título y cuántas tiene. Los grupos vacíos no salen.
- **H-56.b** Dentro de cada grupo, por vencimiento.

## // H-57 · Cómo llegar

- **H-57.a** DADO un lugar ubicado en el mapa, ENTONCES su ficha y el detalle de cada tarea en ese lugar ofrecen «Cómo llegar» con Google Maps, Apple Maps y Waze, a pie.
- **H-57.b** Los enlaces abren en otra pestaña o en la app de mapas y se anuncian como enlaces externos.
