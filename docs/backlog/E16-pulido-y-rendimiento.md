# E16 · Pulido, carga más rápida e icono de la app

Spec: `docs/specs/13-pulido-y-rendimiento.md` · Prioridad: Should (pedido de Justin el 10-dic: «mejorar la app») · Origen: auditoría del 10-dic (axe, capturas a 390 px, tamaño del build)

## // H-44 · Textos sin errores

Como staff, quiero que los textos de la app estén bien escritos para confiar en ella.

- **H-44.a** DADO una tarea a la que le falta un solo paso, ENTONCES el botón dice «Falta 1 paso para finalizar» (no «Faltan 1 paso»). Con dos o más dice «Faltan N pasos para finalizar».

## // H-45 · Marcadores del mapa con una sola parada de teclado

Como administrador que usa teclado o lector de pantalla, quiero que cada lugar del mapa sea un solo control con su nombre en español.

- **H-45.a** DADO el mapa 3D, ENTONCES el contenedor de cada marcador no es un botón ni dice «Map marker»: el único control es el botón del lugar, con su nombre y su estado.
- **H-45.b** DADO el mapa 3D, ENTONCES axe no marca controles anidados (`nested-interactive`).

## // H-46 · La app abre más rápido

Como staff con datos móviles, quiero que la app descargue solo lo que uso.

- **H-46.a** ~~Separar la pantalla del staff y la del administrador.~~ Descartado en la spec 13: se probó y el staff terminaba descargando más (608 kB en vez de 541 kB), porque casi todo el peso son React, Supabase y Motion, que comparten las dos.
- **H-46.c** Las fuentes del logo y del texto se piden desde el principio (`preload`), para que el texto no salte al cargar.

## // H-47 · Icono para la pantalla de inicio

Como staff, quiero agregar la app a la pantalla de inicio del celular y reconocerla por su icono.

- **H-47.a** DADO el navegador, ENTONCES la pestaña muestra el icono de la app (no el genérico).
- **H-47.b** DADO «Agregar a pantalla de inicio» en iPhone o Android, ENTONCES el acceso se llama «Staff I2H», usa el icono de la app y abre a pantalla completa con la franja negra.
- **H-47.c** El icono es el monograma «I2H» blanco con el «2» lima sobre `--color-franja`, igual que el logo, y se ve completo aunque Android lo recorte en círculo.
