# E13 · Inicio animado, navegación e integración continua

Spec: `docs/specs/10-inicio-animado-y-navegacion.md` · Prioridad: Should (calidad de la entrega final) · Origen: plan de la app final (6-dic), DESIGN §3 principio 8, S-31

## // H-32 · Un inicio que se sienta del evento

Como persona del staff, quiero que al abrir la app se vea claramente que es la herramienta del Interact2Hack, sin que me haga esperar.

- **H-32.a** DADO que abro la app, ENTONCES sobre el fondo negro caen tarjetas de aviso de tareas (cinco, con su icono y texto de estado) que se apilan detrás del logo, y el logo pasa de borroso a nítido.
- **H-32.b** La animación dura 1,8 s como máximo; el inicio espera lo que tarde más entre la animación y la sesión, nunca la suma de las dos.
- **H-32.c** DADO el inicio, CUANDO toco la pantalla o presiono una tecla, ENTONCES se salta.
- **H-32.d** DADO «reducir movimiento», ENTONCES el inicio muestra el logo quieto, sin tarjetas que caen ni desenfoque.
- **H-32.e** El inicio se anuncia a lectores de pantalla como «Cargando Staff Interact2Hack»; las tarjetas son decorativas.

## // H-33 · Navegar como en las apps que ya uso

Como persona del staff, quiero que la barra inferior se comporte como la de las apps que uso a diario.

- **H-33.a** DADO un destino activo, ENTONCES su icono se ve relleno y los demás solo con trazo; nunca solo color: el nombre sigue escrito.
- **H-33.b** DADO que bajo en una lista larga, ENTONCES la barra se esconde hacia abajo; CUANDO subo un poco, vuelve. Con el teclado (foco dentro de la barra) nunca se esconde.
- **H-33.c** DADO que toco el destino en el que ya estoy, ENTONCES la pantalla sube al inicio.
- **H-33.d** DADO que cambio de destino, ENTONCES la pantalla nueva entra con un fundido corto y aparece desde su inicio, y si vuelvo a un destino donde ya había bajado, vuelvo a la misma altura.
- **H-33.e** DADO «reducir movimiento», ENTONCES no hay fundidos ni la barra se esconde.

## // H-34 · Iconos más claros

- **H-34.a** Cada destino de la barra tiene un icono propio, reconocible sin el texto, dentro del lenguaje de círculos de DESIGN §5.6, con su versión rellena para el estado activo.
- **H-34.b** Los iconos siguen siendo SVG en línea, sin librerías ni emojis, y heredan el color del texto.

## // H-35 · Que nada se rompa al cambiar el código

Como equipo, quiero que cada pull request se pruebe solo, para no unir algo roto.

- **H-35.a** DADO un pull request o un push a `main`, ENTONCES GitHub Actions corre `npm test`, `npm run build` y las pruebas de punta a punta, y el resultado sale en el pull request.
- **H-35.b** Las pruebas de punta a punta usan un navegador real a 390 px y no tocan el Supabase de producción: las respuestas del servidor se simulan.
- **H-35.c** Cubren al menos: el inicio y su salto, el inicio con movimiento reducido, la bienvenida, el formulario de entrada (validación y error de credenciales), controles de 44 px y que no haya desplazamiento horizontal.
