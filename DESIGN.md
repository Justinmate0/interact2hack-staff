# DESIGN.md · Staff Interact2Hack

Sistema de diseño **«Claro y directo»**, versión 1.15 (11 de diciembre de 2026). Es el de la herramienta de organización del staff del Interact2Hack, con la identidad visual del evento (morado, lima y negro). Viene en dos temas: **claro** (el de siempre, con bloques negros y lima para que se sienta del evento) y **oscuro** (negro de fondo, morado y lima neón).

Este archivo es la fuente de verdad de cómo se **ve** y se **siente** la herramienta. No define funcionalidad (eso lo dice el PRD, `docs/prd/PRD.md`). Cuando una tarea toque la interfaz, el agente lee este archivo antes de escribir código.

## 1. Cómo se usa este archivo

| Pregunta | Respuesta |
| --- | --- |
| ¿Quién lo lee? | El equipo y el agente. |
| ¿Qué decide? | Tokens (color, tipografía, espaciado), componentes, layout, accesibilidad y reglas de estilo. |
| ¿Qué no decide? | Reglas de negocio, textos ni comportamiento. Viven en el PRD y en las specs. |
| ¿Cómo se relaciona con una spec? | La spec cita tokens y componentes **por su nombre** (`--color-vencida`, «Tarjeta de tarea»). No copia valores. |
| ¿Cómo se cambia? | Se edita este archivo y se vuelve a generar `docs/diseno/brand-board.html`. Si algo no coincide, manda este archivo. |
| ¿Qué pasa si choca con una spec? | Gana la spec en lo que hace la herramienta; gana este archivo en cómo se ve. Si la duda sigue, se pregunta antes de implementar. |

## 2. Brief

- **Personalidad:** sencilla de usar, confiable, interactiva.
- **Referente:** Uber, Airbnb y Spotify.
- **Quién la usa:** staff del Interact2Hack y sus administradores, en la USFQ, donde será el evento. El staff la usa sobre todo en el celular; los administradores, en computadora (PRD §1 y R24).
- **Restricción del cliente:** respetar la identidad visual del Interact2Hack. Con los colores basta; lo demás es libre (`docs/cliente/preguntas.md`, P-27).

El proceso que llevó a estas decisiones está en `docs/diseno/brief.md` y `docs/diseno/criticas/`.

**Referencia de interacción (v1.2).** Para la forma de moverse por la app se tomó como referencia una grabación de pantalla de una app de gestión de tareas para celular (ClickUp) que Justin compartió el 1 de diciembre de 2026. Se tomaron patrones (barra inferior flotante, hojas que suben desde abajo, aviso superior, grupos plegables, entrada escalonada), no su apariencia: los colores, tipografías e iconos siguen siendo los de este archivo.

## 3. Principios

1. **Qué hacer y hasta cuándo, primero.** En cada tarea lo primero que se lee es su estado, su título, su lugar y su hora límite.
2. **Nunca solo color.** Todo estado lleva icono y texto. El color refuerza; no informa por sí solo.
3. **Una acción por pantalla.** Un solo botón primario visible. En el celular, la acción principal queda al alcance del pulgar.
4. **El morado es la acción; el lima es lo que está en curso.** El lima marca el estado «En ejecución» y, sobre negro, sirve de acento (cifras, opción activa). Nunca es texto ni borde sobre fondo claro.
5. **Plano y claro.** Sin sombras ni degradados decorativos. La jerarquía sale del tamaño, el peso, el borde y el espacio.
6. **El celular manda.** Se diseña primero para 390 px; el escritorio reutiliza los mismos componentes con más densidad.
7. **Dos temas, los mismos componentes.** Cada token tiene un valor claro y uno oscuro. Los componentes solo usan tokens, así que cambian de tema sin tocarlos.
8. **Movimiento con propósito.** Algo se mueve solo para decir de dónde viene o a dónde se va: una hoja sube desde la acción que la abrió, el detalle entra desde el lado y vuelve por donde vino, un aviso baja y se va. Nada se mueve solo para decorar.

## 4. Decisiones de diseño

| Decisión | Por qué |
| --- | --- |
| Tema claro por defecto, con fondo lila muy suave | El staff usa el celular de pie y a veces al aire libre, y el claro se lee mejor con luz fuerte. Fue la razón para elegir la dirección B (`criticas/critica-direccion-b.md`). |
| Bloques negros dentro del tema claro | Un claro "a secas" no se sentía del Interact2Hack. La franja del logo, la barra inferior del celular y el panel de indicadores del tablero van en negro, con lima y blanco encima. |
| Modo oscuro que sigue al sistema, con interruptor | Cada usuario tiene su gusto, y con poca luz o con una pantalla de celular no tan buena el claro puede no verse bien (razón de Justin en la crítica). El tema se toma de la preferencia del celular o la computadora, y el usuario lo puede cambiar en su perfil. |
| Franja superior negra con el logo | El logo del Interact2Hack solo funciona sobre fondos oscuros (brandboard). Mantiene la identidad del evento en un tema claro. |
| Morado profundo como acción en claro, morado claro en oscuro | Blanco sobre morado profundo da 8,54:1 (el morado neón del brandboard da solo 3,4:1 con blanco). En oscuro, el morado claro `#B794FF` con texto negro da 8,29:1. |
| Sora para el texto y Big Shoulders Display solo para títulos de pantalla y cifras | Es el par del brandboard. Big Shoulders pierde legibilidad por debajo de 24 px, por eso solo de 28 px en adelante y en mayúsculas. |
| Cada estado con icono y texto | La crítica C-1 mostró que «Pendiente» y «En ejecución» se distinguían casi solo por el color. |
| «Sin responsables» como marca y no como sexto estado | El cliente definió cinco estados. Una tarea sin dueño que ya venció es «Vencida» (PRD R9) y lleva esta marca para que el administrador la vea. |
| Aviso al administrador si asigna dos tareas a la misma hora | PRD R29: avisa, no bloquea, porque la tarea solo tiene hora límite. |
| «Finalizar tarea» deshabilitado hasta marcar todo | Es la regla R14 hecha visible: el botón dice cuántos pasos faltan. |
| Confirmación con ventana, no con deslizador | El deslizador no se puede usar con teclado ni lector de pantalla (crítica C-9). |
| Tarjetas en el celular y en el tablero | La tarjeta es el componente central en ambos perfiles (PRD R22); cambia la cantidad por fila. |
| Esquinas redondeadas | Se aleja de las esquinas rectas del brandboard a propósito, para parecerse a Uber y Airbnb y dar sensación de «toque». Los círculos y píldoras del brandboard se mantienen. |
| Sin librería de estilos | El sistema es pequeño. Las variables CSS bastan. |
| Barra inferior flotante tipo píldora (v1.2) | Queda al alcance del pulgar y deja ver el contenido por los lados. El destino activo se marca con una píldora lima que se desliza, así se entiende a dónde se fue. Patrón tomado de la referencia de interacción (§2). |
| Hojas que suben desde abajo (v1.2) | Crear tarea, confirmar y elegir perfil no sacan al usuario de donde estaba: la hoja se cierra y vuelve al mismo lugar. Se cierran con la X, con Esc, tocando el fondo o arrastrando hacia abajo. |
| Botón «Crear» redondo junto a la barra, solo para el administrador (v1.2) | Crear tarea es su acción más frecuente en el celular. El staff no crea tareas (PRD), así que no lo tiene. |
| Aviso superior que baja y se va (v1.2) | Confirma una acción terminada («Tarea creada») sin empujar el contenido. Los avisos que deben quedarse (por vencer, sin conexión) siguen siendo los de §7.6. |
| En escritorio, la misma barra se vuelve menú lateral (v1.3) | Los administradores usan computadora (§2). No es otro componente: la Barra inferior cambia de forma y la píldora lima se desliza en vertical, así se aprende una sola navegación. |
| Marca «Por confirmar con el cliente» (v1.3) | Donde la app aplica un supuesto del PRD que todavía se pregunta al cliente (S-02, S-03, S-12, S-16, S-19, S-24), se ve una marca discreta con el id. En la demo se ve qué está decidido y qué no. |
| Mapa de zonas como plano esquemático (v1.3) | Idea nuestra, no pedida por el cliente: muestra qué pasa en cada lugar del evento y quién está a cargo. Es un plano de bloques, no un mapa real ni ubicación en tiempo real, porque el PRD no pide GPS y no hay que rastrear a nadie. |

## 5. Tokens

Todos los tokens vivirán en `src/styles/tokens.css`: los del tema claro dentro de `:root` y los del oscuro en `[data-tema="oscuro"]` (§5.2). Ningún otro archivo escribe un color, una fuente o un tamaño literal.

### 5.1 Color

Los valores de esta sección son del **tema claro**. Los del tema oscuro están en §5.2; los nombres de token son los mismos.

**Base**

| Token | Valor | Uso |
| --- | --- | --- |
| `--color-fondo` | `#F6F3FB` | Fondo de la página |
| `--color-superficie` | `#FFFFFF` | Tarjetas, paneles, campos |
| `--color-superficie-alta` | `#EDE8F7` | Fondo de insignias neutras, filas al pasar el cursor |
| `--color-borde` | `#DCD5E8` | Bordes decorativos de tarjetas y separadores |
| `--color-borde-control` | `#7A7285` | Borde de campos, casillas y controles |
| `--color-texto` | `#0B0612` | Texto principal |
| `--color-texto-suave` | `#5D5568` | Texto secundario y etiquetas de campo |
| `--color-acento` | `#5B2BB5` | Botón primario, enlaces, anillo de foco, barra de progreso |
| `--color-sobre-acento` | `#FFFFFF` | Texto sobre el acento |
| `--color-franja` | `#050307` | Franja superior con el logo, barra inferior del celular y panel de indicadores |
| `--color-sobre-franja` | `#FFFFFF` | Texto sobre la franja y los bloques negros |
| `--color-sobre-franja-suave` | `#B8AFC8` | Texto secundario sobre negro |
| `--color-acento-franja` | `#5CF000` | Lima de acento sobre negro (cifras, opción activa) |
| `--color-riel-franja` | `#2A2236` | Riel de barras de progreso sobre negro |
| `--color-resaltado` | `#050307` (oscuro: `#5CF000`) | Contorno del lugar que se busca en el mapa (v1.9) |

**Estados de una tarea (PRD R9)**

| Estado | Fondo | Texto e icono | Icono |
| --- | --- | --- | --- |
| No asignado | `--color-no-asignado-fondo` `#ECEAF0` | `--color-no-asignado` `#4A4358` | círculo vacío (solo el contorno) |
| Pendiente | `--color-pendiente` `#5B2BB5` | `--color-sobre-pendiente` `#FFFFFF` | círculo medio lleno |
| En ejecución | `--color-en-ejecucion` `#5CF000` | `--color-sobre-en-ejecucion` `#0B0612` | círculo con un punto al centro que parpadea |
| Completada | `--color-completada` `#1E6B3A` | `--color-sobre-completada` `#FFFFFF` | círculo con visto |
| Vencida | `--color-vencida` `#B3261E` | `--color-sobre-vencida` `#FFFFFF` | círculo con equis |

**Avisos y marcas**

| Token | Valor | Uso |
| --- | --- | --- |
| `--color-por-vencer` | `#FFC857` | Fondo del aviso «vence en menos de 1 hora» (PRD R19). Texto `--color-sobre-aviso` (`#0B0612` en los dos temas). Es un aviso, no un sexto estado. |
| `--color-en-edicion` | `#EDE8F7` | Insignia «En edición» (R13), con icono de círculo con una raya al centro y texto `--color-texto`. |
| `--color-urgente` | `#0B0612` | Fondo de la marca «Urgente» (R17), con texto `--color-sobre-urgente` (`#FFFFFF`) y icono de círculo relleno. |
| `--color-sin-responsables` | `#EDE8F7` | Fondo de la marca «Sin responsables» (S-15), con texto `--color-texto`, borde `--color-borde-control` e icono de círculo de contorno punteado. |
| `--color-atencion` | `#FFC857` | Fondo del aviso al administrador cuando asigna dos tareas a la misma hora (R29). Texto `--color-sobre-aviso`. |

### 5.2 Tema oscuro

Se activa con el atributo `data-tema="oscuro"` en la raíz, o por la preferencia del sistema (`prefers-color-scheme: dark`) cuando el usuario no escogió un tema. El atributo `data-tema="claro"` fuerza el claro. Solo cambian los valores; ninguno de los demás tokens (tipografía, espaciado, radios, movimiento) cambia.

| Token | Valor oscuro |
| --- | --- |
| `--color-fondo` | `#0E0A16` |
| `--color-superficie` | `#17111F` |
| `--color-superficie-alta` | `#231A30` |
| `--color-borde` | `#3A2F4A` |
| `--color-borde-control` | `#8F86A0` |
| `--color-texto` | `#F5F2FA` |
| `--color-texto-suave` | `#B8AFC8` |
| `--color-acento` | `#B794FF` |
| `--color-sobre-acento` | `#0B0612` |
| `--color-franja` | `#050307` (igual; en oscuro lleva un borde inferior de 1 px `--color-borde`) |
| `--color-no-asignado-fondo` / `--color-no-asignado` | `#2A2236` / `#CFC6DD` |
| `--color-pendiente` / `--color-sobre-pendiente` | `#B794FF` / `#0B0612` |
| `--color-en-ejecucion` / `--color-sobre-en-ejecucion` | `#5CF000` / `#0B0612` |
| `--color-completada` / `--color-sobre-completada` | `#52D982` / `#0B0612` |
| `--color-vencida` / `--color-sobre-vencida` | `#FF6B61` / `#0B0612` |
| `--color-por-vencer` y `--color-atencion` | `#FFC857` (igual; el texto `--color-sobre-aviso` también es `#0B0612`) |
| `--color-en-edicion` | `#231A30` |
| `--color-urgente` / `--color-sobre-urgente` | `#F5F2FA` / `#0B0612` |
| `--color-sin-responsables` | `#231A30` |

El interruptor de tema vive en Perfil (celular) y en el menú lateral (escritorio): tres opciones, «Automático», «Claro» y «Oscuro». La elección se guarda en el dispositivo.

### 5.3 Tipografía

| Token | Valor |
| --- | --- |
| `--fuente-texto` | `"Sora", "Segoe UI", system-ui, sans-serif` |
| `--fuente-titulo` | `"Big Shoulders Display", "Arial Narrow", sans-serif` |

| Nivel | Tamaño / alto de línea | Peso | Uso |
| --- | --- | --- | --- |
| `--texto-titulo` | 32 / 32 px, mayúsculas, `--fuente-titulo` | 900 | Título de pantalla. Solo de 28 px en adelante. |
| `--texto-cifra` | 48 / 48 px, `--fuente-titulo` | 900 | Cifras del tablero |
| `--texto-seccion` | 18 / 24 px, `--fuente-texto` | 600 | Título de tarjeta y de sección |
| `--texto-base` | 16 / 24 px | 400 | Texto general (nunca menos de 16 px en campos, para evitar el zoom del celular) |
| `--texto-pequeno` | 14 / 20 px | 400 | Lugar, hora, ayudas. Es el mínimo para texto informativo |
| `--texto-etiqueta` | 14 / 16 px | 600 | Insignias, botones, etiquetas de campo |
| `--texto-navegacion` | 12 / 16 px | 600 | Barra inferior del celular |

### 5.4 Espaciado, radios y bordes

| Token | Valor |
| --- | --- |
| `--espacio-1` … `--espacio-8` | 4, 8, 12, 16, 24, 32, 48, 64 px |
| `--radio-control` | 14 px (botones, campos, tarjetas) |
| `--radio-ventana` | 20 px (ventana de confirmación) |
| `--radio-casilla` | 8 px |
| `--radio-pildora` | 999 px (insignias) |
| `--borde` | 1 px sólido |
| `--borde-estado` | 4 px (borde izquierdo de la tarjeta vencida) |
| `--alto-tactil` | 44 px |
| `--alto-boton` | 48 px |
| `--radio-hoja` | 24 px (esquinas superiores de la Hoja) |
| `--alto-barra-flotante` | 64 px (Barra inferior) |
| `--tam-crear` | 64 px (botón «Crear») |
| `--separacion-barra` | 12 px (de la Barra a los bordes de la pantalla) |
| `--ancho-menu` | 248 px (menú lateral en escritorio, v1.3) |
| `--ancho-maximo` | 1200 px (contenido en escritorio) |
| `--ancho-detalle` | 560 px (panel de detalle y Hoja centrada en escritorio) |
| `--columna-tarjeta` | 320 px (ancho mínimo de una tarjeta en la rejilla) |
| `--escritorio` | 1024 px (desde aquí, menú lateral; las media queries usan el número porque CSS no acepta variables ahí) |

### 5.5 Movimiento

| Token | Valor | Uso |
| --- | --- | --- |
| `--curva` | `cubic-bezier(0.16, 1, 0.3, 1)` | La del brandboard |
| `--duracion-rapida` | 120 ms | Cambios de color al tocar o enfocar |
| `--duracion-media` | 200 ms | Aparición de avisos y de la ventana de confirmación |
| `--pulso` | 1400 ms, ritmo suave, infinito | Solo el punto del icono «En ejecución» (opacidad de 100 % a 20 % y de vuelta) |
| `--duracion-hoja` | 320 ms | Subir una Hoja, entrar al detalle de una tarea, deslizar la píldora de la Barra, abrir un Grupo plegable |
| `--duracion-salida` | 200 ms | Cerrar una Hoja, volver del detalle, irse el Aviso superior. Salir es más rápido que entrar |
| `--escalonado` | 40 ms | Retraso entre una tarjeta y la siguiente al entrar a una lista (máximo 8 tarjetas; las demás entran juntas) |
| `--giro` | 800 ms, lineal, infinito | Solo el icono «Cargando» dentro de un botón mientras se procesa |
| `--tiempo-aviso` | 3000 ms | Lo que el Aviso superior se queda en pantalla antes de irse solo |

**Qué se mueve y cómo (v1.2).** Solo se animan `transform` y `opacity`, para que se vea fluido en celulares sencillos.

| Qué | Entra | Sale |
| --- | --- | --- |
| Hoja | Sube desde abajo (de 100 % a 0) con `--duracion-hoja` y `--curva`; el fondo oscuro aparece a la par | Baja con `--duracion-salida`; si se arrastra, sigue al dedo y se cierra al soltarla más de 25 % abajo |
| Detalle de una tarea | Entra desde la derecha con `--duracion-hoja` | Vuelve hacia la derecha con `--duracion-salida`; también deslizando desde el borde izquierdo |
| Cambio de destino en la Barra | La píldora lima se desliza al destino nuevo con `--duracion-hoja`; el contenido aparece con un fundido y 8 px de subida | — |
| Tarjetas de una lista | Fundido y 8 px de subida, una tras otra con `--escalonado` | Al finalizar una tarea, la tarjeta se desvanece y se encoge con `--duracion-salida` |
| Aviso superior | Baja desde arriba con `--duracion-hoja` | Sube con `--duracion-salida` después de `--tiempo-aviso` |
| Grupo plegable | El contenido se abre con `--duracion-hoja` y el icono gira media vuelta | Se cierra con `--duracion-salida` |
| Casilla del checklist | Al marcarla crece a 110 % y vuelve, y el visto se dibuja con `--duracion-media` | — |
| Cifras del tablero | Cuentan desde 0 hasta su valor en `--duracion-hoja` la primera vez que se muestran | — |
| Pantalla de bienvenida | El logo aparece y las tarjetas de ejemplo entran una tras otra con `--escalonado` | — |

Con `prefers-reduced-motion: reduce`, todas las duraciones pasan a 0, nada se desliza, las cifras aparecen directo con su valor, el punto no parpadea y el icono «Cargando» no gira.

### 5.6 Iconos

Todos los iconos son **círculos** de 16 px, dibujados en SVG con trazo de 1,6 px y el color del texto que acompañan. No se usan emojis ni símbolos de texto en ningún lugar de la interfaz. Lo que cambia es lo que lleva el círculo por dentro, para que se distingan sin depender del color:

| Icono | Dibujo | Dónde |
| --- | --- | --- |
| No asignado | Círculo vacío | Insignia de estado |
| Pendiente | Círculo medio lleno | Insignia de estado |
| En ejecución | Círculo con un punto al centro que parpadea | Insignia de estado |
| Completada y éxito | Círculo con visto | Insignia y aviso de éxito |
| Vencida y error | Círculo con equis | Insignia y aviso de error |
| En edición | Círculo con una raya | Marca |
| Urgente | Círculo relleno | Marca |
| Sin responsables | Círculo de contorno punteado | Marca |
| Atrasada | Círculo con manecillas y un punto al centro | Marca (v1.4, N-17) |
| Reabierta | Círculo con una flecha que vuelve | Marca (v1.4, R30) |
| Desactivado | Círculo con dos rayas verticales (pausa) | Marca (v1.5, N-19) |
| Por vencer | Círculo con manecillas | Aviso |
| Sin conexión | Círculo con una diagonal | Aviso |
| Atención al asignar | Círculo con exclamación | Aviso |
| Mis tareas | Círculo con dos vistos y dos rayas (lista hecha) | Barra inferior (v1.7) |
| Historial | Círculo con un reloj y una flecha que vuelve | Barra inferior (v1.7) |
| Perfil | Círculo con una cabeza (punto y arco) | Barra inferior |
| Tablero | Círculo con tres barras de distinta altura | Barra inferior (v1.7) |
| Equipo | Círculo con dos personas | Barra inferior (v1.7) |
| Mapa | Círculo con un pin de ubicación | Barra inferior (v1.7) |
| Crear | Círculo con una cruz | Botón «Crear» |
| Cerrar | Círculo con equis fina | Hoja |
| Plegar | Círculo con un ángulo hacia abajo | Grupo plegable |
| Cargando | Arco de tres cuartos de círculo que gira | Botón mientras se procesa |

**Iconos de destino rellenos (v1.7, spec 10).** En la barra, el destino activo lleva su icono relleno: el aro se llena con el color del texto y el dibujo interior toma el color de fondo (`--fondo-icono`, lima en la píldora activa). Los demás destinos van solo con trazo. El nombre siempre va escrito, así que nunca depende solo del relleno.

Solo parpadea el punto de «En ejecución» (`--pulso`, ver §5.5): es lo único que está pasando en ese momento. Con `prefers-reduced-motion: reduce` el punto queda fijo y el icono se sigue distinguiendo por su dibujo. La casilla del checklist usa un visto simple, no un círculo.

## 6. Layout

| Ancho | Comportamiento |
| --- | --- |
| Hasta 640 px (celular) | Una columna. Franja negra con el logo arriba. Barra inferior flotante (§7.10) separada `--separacion-barra` de los bordes y del borde inferior seguro del celular. Staff: tres destinos, Mis tareas, Historial y Perfil. Administrador: Tablero, Mapa, Equipo y Perfil, más el botón «Crear» a la derecha. El aviso de vencimiento y el de falta de conexión van entre la franja y el contenido. |
| 641 a 1023 px | Dos columnas de tarjetas; la Barra sigue flotando abajo. |
| 1024 px o más (staff y administrador, v1.3) | La Barra se vuelve menú lateral negro de `--ancho-menu`, debajo de la franja, con la píldora lima deslizándose en vertical y «Crear tarea» como botón con texto. Contenido de `--ancho-maximo`. Tarjetas en rejilla (`--columna-tarjeta` mínimo, 3 o 4 por fila). El detalle del staff entra como panel a la derecha de `--ancho-detalle`, sin tapar el menú. Las Hojas se muestran como ventana centrada que aparece con un leve desplazamiento hacia arriba. |

Márgenes laterales: `--espacio-4` en celular y `--espacio-6` en escritorio. Sin desplazamiento horizontal a 390 px.

**Tablero del administrador (PRD R22).** Grupos en este orden, cada uno con un encabezado que lleva su nombre y la cantidad: Vencidas, Atrasadas (v1.4: vencidas que el estudiante ya empezó y puede terminar, S-27), Próximas a vencer, En ejecución, Pendientes, Sin asignar y Completadas. Completadas va al final, plegado, y se abre al tocarlo. Una tarea sin asignar a la que le falta menos de 1 hora va en Próximas a vencer, y una vencida sin responsables va en Vencidas con su marca (PRD R22, S-11, S-15).

## 7. Componentes

### 7.1 Botón

| Variante | Fondo | Texto | Borde |
| --- | --- | --- | --- |
| Primario | `--color-acento` | `--color-sobre-acento` | — |
| Secundario | `--color-superficie` | `--color-acento` | `--color-borde-control` |
| Peligro | `--color-superficie` | `--color-vencida` | `--color-vencida` |

Alto `--alto-boton` en el celular y mínimo `--alto-tactil` en cualquier lugar. Estados: normal, presionado (fondo un tono más oscuro), foco (anillo de 3 px en `--color-acento` con 2 px de separación), deshabilitado (opacidad 0.5, `not-allowed`, y el motivo escrito junto al botón). Un solo botón primario por pantalla.

### 7.2 Formulario

Etiqueta arriba en `--texto-etiqueta` y `--color-texto-suave`. Campo con borde `--color-borde-control`, `--radio-control` y alto `--alto-tactil`. Incluye:

- **Campo de texto** (nombre, correo, teléfono, título, observaciones).
- **Selector de lugar:** lista con la última opción «Otro…» (v1.4, N-14); al elegirla aparece un campo de texto «Nombre del lugar» (máximo 60 caracteres) y el lugar nuevo queda guardado en la lista (S-26).
- **Selector de responsables:** campo «Buscar por nombre» arriba (v1.4, N-15) con el contador «N elegidos»; muestra solo a los disponibles (R5); si no hay ninguno, dice «Nadie está disponible a esa hora». Si el estudiante elegido ya tiene otra tarea que vence a la misma hora, aparece debajo el Aviso de atención (§7.6) y el botón sigue activo (R29).
- **Disponibilidad:** días y un solo rango de horas por día (S-25).
- **Entrega de credenciales:** al crear un usuario, el administrador elige «Enviar por correo» o «Se las doy yo» (R4).
- **Indicaciones adicionales:** área de texto opcional, máximo 1000 caracteres (v1.4, N-16). El staff la ve arriba de los pasos.
- **Casilla «Urgente».**

Estados: normal, foco (anillo), con error (borde y mensaje en `--color-vencida`, con el mensaje debajo y enlazado con `aria-describedby`), deshabilitado, bloqueado (cuando la tarea está en ejecución o en edición: campos de solo lectura con el motivo).

### 7.3 Insignia de estado

Píldora (`--radio-pildora`) con icono y texto, en los colores de §5.1. Una por tarea. Estados: No asignado, Pendiente, En ejecución, Completada, Vencida. Marcas adicionales: «En edición» (círculo con raya), «Urgente» (círculo relleno), «Sin responsables» (círculo punteado, con borde `--color-borde-control`), «Atrasada» (v1.4: fondo `--color-por-vencer` con texto `--color-sobre-aviso`, va junto a la insignia «Vencida» cuando el estudiante ya había empezado; N-17, S-27) y «Reabierta» (v1.4: superficie con borde `--color-borde-control`; dice «Reabierta N veces» si pasó más de una vez y se queda aunque se vuelva a completar, como rastro; R30). El texto siempre está visible; el icono es decorativo (`aria-hidden`).

### 7.4 Tarjeta de tarea

Superficie blanca, `--radio-control`. Borde `--color-borde` si es solo informativa y `--color-borde-control` si se puede tocar (v1.4, C-01): así se nota que es un botón.

- **Staff (celular):** arriba la Insignia de estado. Después el título en `--texto-seccion`, el lugar y la hora límite en `--texto-pequeno`, el contador de tiempo restante (R21) y, al abrirla, los compañeros con su enlace para llamar. Toda la tarjeta es tocable.
- **Administrador (tablero):** igual, más la línea «Responsables» con sus nombres, o «Sin responsables». Si la ejecuta alguien, dice «Ejecuta: [nombre]».
- **Urgente abierta:** lleva la insignia «Pendiente» y la marca «Urgente», y va en el grupo Pendientes, no en Sin asignar (PRD S-20).

Estados: pendiente, en ejecución, completada, vencida (borde izquierdo `--borde-estado` en `--color-vencida`; si no tiene responsables, además la marca «Sin responsables»), por vencer (el aviso ámbar aparece arriba de la lista del staff y la hora límite va en negrita), bloqueada (en ejecución o en edición: candado y sin acciones de edición).

### 7.5 Ítem de checklist

Fila de al menos 48 px de alto; toda la fila es el área táctil. Casilla de 24 px con `--radio-casilla` y borde `--color-borde-control`; marcada, se rellena con `--color-acento` y una marca blanca. Estados: sin marcar, marcado, foco (anillo), deshabilitado (otro responsable la ejecuta o la tarea está vencida: texto en `--color-texto-suave` y el motivo escrito arriba de la lista).

Debajo de la lista: texto «2 de 5 pasos» y barra de progreso en `--color-acento` sobre `--color-borde`.

### 7.6 Aviso

Bloque con icono y texto, en la parte superior de la pantalla y con `role="status"` (`role="alert"` para los de error).

| Tipo | Fondo | Texto | Icono |
| --- | --- | --- | --- |
| Por vencer (R19) | `--color-por-vencer` | `--color-sobre-aviso` | círculo con manecillas |
| Sin conexión (R27) | `--color-vencida` | `--color-sobre-vencida` | círculo con diagonal |
| Atención al asignar (R29) | `--color-atencion` | `--color-sobre-aviso` | círculo con exclamación |
| Éxito | `--color-completada` | `--color-sobre-completada` | círculo con visto |
| Error | `--color-vencida` | `--color-sobre-vencida` | círculo con equis |

El aviso «Sin conexión a internet» se queda mientras no haya red y desaparece solo al volver. El aviso de atención dice, por ejemplo, «Ana Torres ya tiene otra tarea que vence a las 08:30». Es informativo: no impide asignar.

### 7.7 Ventana de confirmación

Aparece al presionar «Finalizar tarea» (R14). Fondo `--color-superficie`, `--radio-ventana`, título «¿Finalizar la tarea?» y dos botones: «Sí, finalizar» (primario) y «Cancelar» (secundario). Atrapa el foco, se cierra con Esc y el foco vuelve al botón que la abrió. En el celular se presenta como una Hoja corta (§7.11) con las mismas reglas; no se confirma arrastrando, solo con el botón (crítica C-9).

### 7.8 Indicador del tablero

Para el tablero del administrador (R22). Es un panel negro (`--color-franja`, con `--radio-control`) con una fila de indicadores, uno por estado: la cifra en `--texto-cifra` y `--color-sobre-franja`, y debajo el nombre del estado con su icono en `--color-sobre-franja-suave`. Ejemplo: «5» y «Completadas». Un indicador con 0 se muestra igual, con la cifra en `--color-sobre-franja-suave`. Si hay tareas vencidas, el indicador de Vencidas lleva el fondo `--color-vencida` con texto `--color-sobre-vencida`. Abajo va el resumen «5 de 10 completadas» con una barra en `--color-acento-franja` sobre `--color-riel-franja`.

### 7.9 Estados de pantalla

| Estado | Qué se muestra |
| --- | --- |
| Cargando | Esqueletos del tamaño de las tarjetas, sin animación si hay movimiento reducido. |
| Vacío | Texto que explica qué falta: «No tienes tareas asignadas por ahora.» |
| Error | Aviso de error con la acción «Reintentar». |
| Sin conexión | Aviso de §7.6; los botones de guardar y finalizar quedan deshabilitados con el motivo escrito. |

### 7.10 Barra inferior (v1.2)

Píldora negra (`--color-franja`, `--radio-pildora`) de `--alto-barra-flotante` de alto, fija abajo y separada `--separacion-barra` de los bordes. En el tema oscuro lleva un borde de 1 px `--color-borde`. Cada destino tiene su icono de §5.6 y su nombre en `--texto-navegacion`, en `--color-sobre-franja-suave`. El destino activo lleva detrás una píldora `--color-acento-franja` con el icono y el texto en `--color-franja`; la píldora se desliza de un destino a otro (§5.5).

- **Contador:** un número en una píldora pequeña sobre el icono. En Mis tareas cuenta las tareas por hacer del staff (lima con texto negro). En Tablero cuenta las vencidas (`--color-vencida` con `--color-sobre-vencida`) y solo aparece si hay alguna. El número se lee también por lector de pantalla («Mis tareas, 2 por hacer»).
- **Botón «Crear»** (solo administrador): círculo `--color-acento` de `--tam-crear` con el icono Crear en `--color-sobre-acento`, a la derecha de la píldora. Abre la Hoja «Nueva tarea».
- **Estados:** normal, activo, presionado (el destino se encoge a 94 %), foco (anillo `--color-acento-franja` sobre negro).
- Es un `nav` con `aria-label="Principal"`; el destino activo lleva `aria-current="page"`.
- **Como en Instagram (v1.7, spec 10).** Al bajar más de 8 px la barra (con el botón «Crear») se esconde hacia abajo con `--duracion-hoja`; al subir un poco, vuelve. Cerca del inicio de la pantalla, con el foco de teclado dentro de la barra, en escritorio (menú lateral) o con movimiento reducido, nunca se esconde. Tocar el destino en el que ya se está sube la pantalla al inicio. Cada destino recuerda su altura: al volver, la pantalla queda donde se dejó. La pantalla nueva entra con un fundido y una subida de 8 px (`--duracion-hoja`, `--curva`).

### 7.11 Hoja (v1.2)

Panel que sube desde abajo sobre un fondo `--color-fondo-ventana`. Fondo `--color-superficie`, esquinas superiores `--radio-hoja`. Arriba lleva un asa (píldora de 36 × 4 px en `--color-borde-control`), el título en `--texto-seccion` y el botón Cerrar (icono Cerrar, área de 44 × 44 px).

- **Alto:** se ajusta a su contenido hasta el 92 % de la pantalla; si el contenido es más largo, se desplaza por dentro.
- **Cerrar:** botón Cerrar, Esc, tocar el fondo o arrastrar el asa hacia abajo más del 25 % de su alto. Si se suelta antes, vuelve a su lugar.
- **Accesibilidad:** `role="dialog"`, `aria-modal="true"`, título enlazado con `aria-labelledby`, atrapa el foco y al cerrarse el foco vuelve al botón que la abrió. Mientras está abierta, el resto de la pantalla no se desplaza.
- **Usos:** Nueva tarea (administrador), confirmación de finalizar (§7.7) y elegir el usuario de staff en la entrada del prototipo.

### 7.12 Aviso superior (v1.2)

Píldora flotante que baja desde arriba, centrada, por encima de la franja. Usa los colores del Aviso de éxito o error de §7.6, con su icono. Se va sola después de `--tiempo-aviso`, o al tocarla. Tiene `role="status"`. Solo confirma acciones terminadas: «Tarea creada», «Tarea finalizada». Los avisos que deben quedarse (por vencer, sin conexión, atención) siguen siendo los de §7.6, dentro del contenido.

### 7.13 Grupo plegable (v1.2)

Encabezado de grupo del tablero con su nombre, su cantidad y el icono Plegar a la derecha. Todo el encabezado es un botón de al menos 44 px con `aria-expanded`, con borde `--color-borde-control`, `--radio-control` y fondo `--color-superficie` para que se vea tocable (v1.4, C-01). Abierto, el icono apunta hacia arriba. Vencidas, Próximas a vencer, En ejecución, Pendientes y Sin asignar empiezan abiertos; Completadas empieza cerrado (§6).

### 7.14 Resumen tocable (v1.2)

Fila de píldoras arriba de la lista de Mis tareas («Todas», «Por vencer», «En ejecución», «Pendientes»), cada una con su cantidad. Tocar una filtra la lista; la activa va en `--color-acento` con `--color-sobre-acento`, las demás en `--color-superficie` con borde `--color-borde-control`. Si hay más de las que caben, la fila se desplaza de lado sin mostrar barra. En el tablero, cada Indicador también es tocable y lleva al grupo de ese estado.

### 7.15 Encabezado que se compacta (v1.2)

El título de la pantalla (`--texto-titulo`) va debajo de la franja. Cuando el usuario baja y el título sale de la vista, su nombre aparece en la franja en `--texto-etiqueta` con un fundido de `--duracion-media`, para que siempre se sepa dónde se está.

### 7.16 Bienvenida del prototipo (v1.2)

**Inicio animado (v1.7, spec 10, S-31).** Antes de la bienvenida: fondo `--color-franja` a pantalla completa. Cinco avisos de tareas (fondo `--color-riel-franja`, radio `--radio-control`, icono de estado y dos líneas: tarea y «lugar · estado») caen desde arriba uno tras otro con un resorte y se apilan debajo del logo: el último queda adelante y los anteriores asoman abajo, un poco más chicos, con el texto apagado. Al mismo tiempo el logo grande pasa de desenfocado (14 px) y un poco más grande a nítido. La animación dura `--duracion-inicio` (1,8 s) como máximo; el inicio espera lo que tarde más entre la animación y la sesión. Un toque o cualquier tecla lo salta. Es un `role="status"` con el nombre «Cargando Staff Interact2Hack»; los avisos son decorativos (`aria-hidden`). Con movimiento reducido: solo el logo, quieto, por `--duracion-inicio` reducido (600 ms). Si después del salto la sesión todavía no responde, se ve el esqueleto de carga; a los 8 s sin respuesta se sigue a la bienvenida. Tiempos y desenfoque salen de los tokens `--duracion-inicio`, `--escalonado-inicio` y `--desenfoque-inicio`.

Primera pantalla. Fondo `--color-franja` a pantalla completa, el logo grande, una frase corta y una pila de tarjetas de ejemplo con las cinco insignias de estado que entran una tras otra (§5.5). Abajo, un botón «Iniciar sesión» y la nota «No hay registro: tu cuenta la crea un administrador» (v1.3).

### 7.17 Inicio de sesión (v1.3)

Hoja con «Correo institucional» y «Contraseña» (con botón «Mostrar»). «Entrar» queda deshabilitado hasta que haya un correo válido y una contraseña, y mientras tanto se escribe por qué. Al presionar, el botón muestra Cargando; si falla, aparece el aviso de error «Correo o contraseña incorrectos.» arriba del formulario, sin decir cuál de los dos está mal. Debajo, el enlace «¿Olvidaste tu contraseña?» cambia la Hoja a «Recuperar contraseña» (R4). En el prototipo, unas píldoras «Cuentas de ejemplo» llenan el formulario; en la versión real no existen.

### 7.18 Marca «Por confirmar con el cliente» (v1.3)

Píldora de contorno punteado `--color-borde-control`, texto `--color-texto-suave` en `--texto-navegacion`: «Por confirmar con el cliente · S-xx». Va junto al motivo o la confirmación que aplica el supuesto, nunca en lugar del texto. No es un botón. Las ideas que no salieron del cliente (el Mapa) llevan una nota del mismo estilo, en bloque, con el icono de atención.

### 7.19 Mapa de zonas (v1.3, idea nuestra)

Plano de bloques dentro de un marco punteado, uno por lugar del evento (PRD R8). Cada bloque es un botón con el nombre del lugar, la cantidad de tareas activas en Big Shoulders, una píldora por estado con su icono y número, y los avatares de quienes las tienen (máximo cuatro y «+n»). Si alguien está ejecutando una tarea ahí, un punto `--color-acento` parpadea junto al nombre (el mismo `--pulso` del estado En ejecución; con movimiento reducido queda fijo; no es lima porque va sobre fondo claro, §3.4). Si hay vencidas, el bloque lleva el borde izquierdo `--borde-estado` en `--color-vencida`, como la tarjeta vencida. Un lugar sin tareas va con borde punteado y sin fondo. Al tocar un bloque sube una Hoja con sus tareas, y al tocar una tarea se abre su detalle. «Agregar lugar» abre una Hoja con un solo campo. Debajo del título, la nota de idea nuestra (§7.18) dice que no es ubicación en tiempo real.

**Mapa 3D del campus (v1.6, spec 09, S-30).** Arriba del plano, segmentos de dos opciones (§7.14) «Mapa 3D» y «Lista»; se abre en «Mapa 3D» si el navegador tiene WebGL, y si no, en «Lista». El mapa es un marco `--radio-hoja` con borde `--color-borde`, alto `--alto-mapa` (mínimo `--alto-minimo-mapa`), inclinado 55° sobre la USFQ, con el estilo base Liberty de OpenFreeMap y los edificios en 3D pintados con `--color-superficie-alta` para que se vean del evento. Solo se mueve dentro de unos 3 km del campus. Arriba a la izquierda va el botón secundario «Centrar el campus» y a la derecha los controles de acercar, alejar y brújula de MapLibre.

Cada lugar ubicado es un **marcador**: una píldora de 44 px de alto como mínimo y `--ancho-marcador` de ancho como máximo, con una punta abajo, el nombre en negrita (con puntos suspensivos si no cabe) seguido de « · n» con las tareas activas, y debajo el estado más urgente con su icono y su texto («2 vencidas», «1 por vencer», «1 en ejecución», «Todo completado», «Sin tareas»). El color sigue al estado más urgente, en este orden: vencida (`--color-vencida`), atrasada y por vencer (`--color-por-vencer`), en ejecución (`--color-en-ejecucion`), pendiente (`--color-pendiente`), todo completado (`--color-completada`); sin asignar o sin tareas va en superficie con borde de control. Nunca solo color: el texto y el icono siempre dicen el estado. Tocar un marcador abre la misma Hoja del lugar.

**Ubicar un lugar.** El administrador abre la Hoja del lugar y toca «Ubicar en el mapa» (o «Mover en el mapa» si ya tiene punto; «Quitar del mapa» lo saca). Arriba del mapa sale una franja negra «Toca el mapa donde está …» con «Cancelar», el marco gana un contorno `--color-acento` el centro de la vista lleva una cruz `--color-acento` y el siguiente toque fija el punto; para teclado y lector de pantalla, el botón primario «Usar el centro del mapa» fija el punto en la cruz. Tocar un marcador en este modo no lo mueve. Un toque fuera del campus muestra un Aviso de error y no guarda. Debajo del mapa, la lista «Sin ubicar en el mapa» trae los lugares que todavía no tienen punto, cada uno con su botón «Ubicar».

**Si el mapa no carga.** Sin WebGL, sin internet o si el estilo base falla, sale un Aviso («El mapa base no cargó.» o «Sin conexión: el mapa necesita internet.») y la vista pasa a «Lista», el plano de bloques de siempre. El aviso trae «Reintentar» (si hay WebGL). Si el estilo base no llega en 15 segundos o el archivo del mapa no descarga, pasa lo mismo («El mapa no se pudo abrir.»). MapLibre se descarga solo al abrir «Mapa 3D», en un archivo aparte. La atribución de OpenFreeMap, OpenMapTiles y OpenStreetMap va siempre visible. Los controles de MapLibre miden 44 × 44 px y dicen su nombre en español («Acercar», «Alejar», «Volver al norte»). Con movimiento reducido, «Centrar el campus» salta sin animación. El mapa no usa GPS ni muestra personas.

### 7.20 Detalle del administrador (v1.3)

Hoja con la insignia, las marcas, el título, el lugar, la hora y el tiempo restante; los responsables con su teléfono (enlace `tel:`); los pasos en solo lectura (círculo con visto o vacío); las observaciones del staff con borde izquierdo y en cursiva; y quién la completó. Abajo, «Editar» (o «Cambiar fecha o reasignar» si está vencida) y «Eliminar». En una completada va «Reabrir» (v1.4, R30): cambia la misma Hoja a un formulario con «Nueva fecha y hora límite» (obligatoria, futura) y «Aclaración para el staff» (opcional, se agrega a las indicaciones), y los botones «Reabrir tarea» y «Cancelar» (S-28). Arriba de los botones van, como Aviso de atención, los responsables desactivados que salen, si queda sin responsables, quién no está disponible a la nueva hora (R5) y los choques de hora (R29); avisan, no bloquean. Si no se puede (en ejecución, completada u otro administrador la está editando), los botones quedan deshabilitados y se escribe el motivo. «Eliminar» cambia la misma Hoja a una confirmación; no se abre una segunda Hoja encima.

Mientras un administrador edita, la tarjeta lleva la marca «En edición por [nombre]» (`--color-en-edicion`, icono de círculo con una raya) para los demás, y «La estás editando» para él (R13).

### 7.21 Usuarios y disponibilidad (v1.3)

Equipo separa «Staff» y «Administradores»; cada persona es una tarjeta tocable con avatar, nombre y su disponibilidad en una línea («Todos los días, 07:00 a 23:59»). El master lleva la píldora negra «Master». «Nuevo usuario» abre una Hoja con perfil (segmentos Staff o Administrador), nombre, correo, celular, contraseña inicial con botón «Generar», la entrega de credenciales (segmentos «Enviar por correo» o «Se las doy yo») y, para el staff, el editor de disponibilidad: una fila por día, de lunes a domingo, con una casilla y dos campos de hora (R5, S-25). Al crear, la misma Hoja muestra las credenciales en un bloque `--color-superficie-alta` con letra monoespaciada para copiarlas. La ficha de una persona permite editar sus datos, cambiar su contraseña y desactivarla (v1.5, N-19: nunca se borra); el botón «Desactivar usuario» del master y el propio quedan deshabilitados con el motivo. La confirmación dice que no se borra, cuántas completadas conserva y de cuántas pendientes sale (S-24).

**Disponibles ese día (v1.5, R31, N-20).** Arriba de Equipo, una tarjeta con el título «Disponibles ese día», la cantidad a la derecha, una fila de chips de días (§7.14: «Hoy», «Mañana» y después «Mié 16», con `aria-pressed`) y la lista de quienes están ese día: filas tocables de 44 px con avatar chico, nombre en negrita y el rango en `--color-texto-suave` («08:00 a 14:00» o «Todo el día»), ordenadas por hora de inicio. Si no hay nadie: «Nadie del staff está disponible ese día.». Debajo, la marca «Por confirmar con el cliente · S-29». Tocar una fila abre la ficha.

**Desactivados (v1.5).** Al final de Equipo, un Grupo plegable (§7.13) «Desactivados» que empieza cerrado. Cada tarjeta lleva la marca «Desactivado» (superficie alta, texto suave, borde `--color-borde-control`). Su ficha no tiene «Editar» ni «Cambiar contraseña»: explica que no puede entrar y tiene un solo botón primario «Reactivar». En la ficha de alguien con foto, el administrador tiene además «Quitar su foto» (secundario).

**Hoy en el evento (v1.5, C-09).** En el tablero, debajo del panel de indicadores, una tarjeta tocable con «Hoy en el evento» en negrita, la cantidad del staff a la derecha y debajo los primeros nombres («Ana, Luis y 3 más») en `--color-texto-suave`. Lleva a Equipo.

**Perfil propio (v1.5, N-21).** Tarjeta «Mi nombre y mi foto» con los botones secundarios «Cambiar nombre» (abre una Hoja con un campo, máximo 80 caracteres), «Poner foto» o «Cambiar foto» (abre el selector de archivos; mientras sube dice «Subiendo…» con el círculo que gira) y «Quitar foto» si hay una. Un error de foto va como Aviso de error debajo. El correo y el teléfono no se editan aquí.

**Avatar con foto (v1.5).** Si la persona tiene foto, el avatar es la imagen recortada al mismo tamaño y forma (`object-fit: cover`); si no tiene o no carga, las iniciales de siempre. La foto es decorativa (`alt=""`): el nombre siempre va escrito al lado.

### 7.22 Orientación: qué me toca y qué falta (v1.8, spec 11)

La app propone la siguiente acción en vez de solo listar (S-32). Todo lleva icono y texto, y entra con la subida de siempre (`--subida`, `--duracion-hoja`, `--curva`).

**Tarjeta «Ahora» (staff).** Primera cosa de Mis tareas, debajo del título. Bloque `--color-franja` con radio `--radio-control`: arriba la etiqueta en mayúsculas lima («Ahora», «Todo listo» o «En espera», con su icono), al medio un anillo de avance de `--tam-anillo` (riel `--color-riel-franja`, arco `--color-acento-franja` de `--grosor-anillo`, «1/4» en el centro) junto al título en `--fuente-titulo` («Sigue con «…»», «Termina «…»», «Lo siguiente: «…»») y el detalle en `--color-sobre-franja-suave` («Te faltan 3 de 4 pasos · Faltan 45 min · Salón Azul»). Abajo un solo botón lima (`.boton.lima`: fondo `--color-acento-franja`, texto `--color-franja`) que abre la tarea. Sin nada que hacer: «Estás al día» con el icono de éxito y sin botón. Si sus tareas dependen de otros: «Nada que puedas hacer ahora» con el icono de atención. El arco crece con `--duracion-hoja` al marcar un paso.

**Botón «Ayuda».** Píldora de 44 px junto al título de Mis tareas y del Tablero, con el icono de interrogación. Abre la Hoja «¿Qué significa cada estado?»: cada estado o marca (Pendiente, En ejecución, Por vencer, Vencida, Atrasada, Completada, Urgente; para el administrador también No asignado) con su insignia y una línea de qué hacer, según el perfil, y al final «Ver la guía otra vez».

**Guía de primera vez.** Hoja «Así funciona tu app» (staff) o «Así funciona el tablero» (administrador) con tres pantallas: un círculo negro de `--tam-icono-guia` con el icono en lima, el título en `--fuente-titulo` y una línea en `--color-texto-suave`. Debajo de los botones, la marca «Por confirmar con el cliente · S-32». Abajo, puntos de avance (`--tam-punto-guia`; el activo se alarga y toma `--color-acento`), «Siguiente» (primario) y «Saltar» (secundario); la última dice «Entendido». Cambia de pantalla deslizando 32 px. Sale sola una vez por perfil y dispositivo, y se reabre desde Perfil, tarjeta «Ayuda».

**Necesita tu atención (administrador).** Primera tarjeta del Tablero, arriba del panel de indicadores. Superficie con borde izquierdo `--borde-estado` de `--color-por-vencer`, título con el icono de atención y la cantidad en una píldora negra con número lima. Cada fila es un botón de 48 px o más: icono del caso (vencida en `--color-vencida`, sin responsables punteado, por vencer, atrasada), el nombre de la tarea en negrita y debajo el motivo y qué hacer en `--color-texto-suave` («Venció sin terminarse. Cámbiale la fecha o reasígnala.»), y una flecha. Se ven tres; «Ver las N» despliega el resto con una animación de altura. Sin nada: «Todo en orden» con el icono de éxito y borde `--color-completada`.

**Aviso resumido de por vencer.** Un solo Aviso amarillo (§7.6) para todas las tareas por vencer: con una, la nombra; con varias, «3 tareas vencen en menos de 1 hora. La primera, en 25 min.». En Mis tareas es un botón con la píldora negra «Ver» que filtra la lista a «Por vencer» y baja a ella (si había un detalle abierto, sale con su animación de siempre); va dentro de una región `role="status"` para que el lector de pantalla lo anuncie. El aviso de sin conexión siempre va primero.

**Detalle del staff.** El primer paso sin marcar se pinta con `--color-superficie-alta` y lleva a la derecha la píldora negra «Sigue» con texto lima; su casilla tiene borde de 2 px `--color-acento`. El botón fijo dice «Faltan N pasos para finalizar» (deshabilitado) hasta que no falte ninguno; entonces dice «Finalizar tarea». Si la tarea no se puede tocar, el motivo va en un recuadro `--color-superficie-alta` con el icono de atención (o de sin conexión), el motivo en negrita y debajo qué hacer; en ese caso no se muestra el botón de finalizar, salvo sin conexión o si igual la puede finalizar (una atrasada propia con todo marcado, N-17): entonces el recuadro dice «Ya marcaste todos los pasos: puedes finalizarla abajo.».

### 7.23 Mapa más claro y tablet (v1.9, spec 12)

**Leyenda de colores.** Debajo del mapa 3D, «Qué significa cada color» con una píldora por urgencia (`.pildora-lugar`, mismos colores que el marcador, icono y nombre): Vencida, Atrasada, Por vencer, En ejecución, Pendiente, Sin asignar, Todo completado y Sin tareas (borde punteado y aro punteado). Debajo: «Cada marcador muestra el estado más urgente de ese lugar.».

**Lugares.** Debajo de la leyenda, la lista «Lugares» ordenada del más urgente al menos urgente (R22; a igual estado, primero el lugar cuya tarea vence antes), con la línea suave «Del más urgente al menos urgente. Toca un lugar para ver sus tareas.». Sin lugares, el estado vacío «Todavía no hay lugares.». Cada fila de 48 px o más: el nombre en negrita y debajo la píldora del estado más urgente («1 vencida») con las activas en `--color-texto-suave` («4 activas», «· sin ubicar»). Tocar la fila abre la Hoja del lugar. A la derecha, el botón secundario chico «Ver» con el icono del mapa (vuela al marcador en `--duracion-hoja` × 2, o salta con movimiento reducido, lo resalta con un contorno `--borde-enfasis` de `--color-resaltado`, queda encima de los demás y recibe el foco; el resaltado se quita al arrastrar el mapa) o «Ubicar» si todavía no está en el mapa. Un lugar escrito a mano en una tarea dice «Escrito en la tarea: no se ubica». El anillo de foco gana sobre el resaltado. En tablet vertical, la lista va en dos columnas. Reemplaza la sección «Sin ubicar en el mapa».

**Marcadores.** El nombre largo se lee en hasta dos líneas; las activas van en la línea del estado («1 vencida · 4 activas»). «Sin asignar» usa `--color-no-asignado-fondo` y «Sin tareas» fondo de superficie con borde punteado. El marcador con foco o resaltado queda encima.

**Vista «Lista».** Los lugares van del más urgente al menos urgente; el primero ocupa dos columnas. El borde izquierdo `--borde-estado` toma el color del estado más urgente. Los estados se leen con texto («1 vencida · 2 por vencer»), en píldoras del mismo color. La leyenda va en una fila: el punto que late (alguien ejecutando) y el borde (muestra de tres colores). «Sin asignar» lleva borde `--color-no-asignado` y «Sin tareas» borde punteado.

**Encabezado del mapa.** Una sola línea en `--color-texto-suave` («Muestra dónde están las tareas, no dónde está cada persona.») y la marca «Por confirmar con el cliente · S-30»; ya no lleva el recuadro de idea nuestra.

**Tablet vertical (641 a 1023 px).** El detalle del staff ocupa toda la pantalla; su contenido mide como máximo `--ancho-detalle` y va centrado. **Tablet horizontal y escritorio (1024 px o más).** Detrás del panel del detalle, un fondo `--color-fondo-ventana` que entra con un fundido y cierra el panel al tocarlo. El panel se comporta como ventana: al abrir, el foco va a «Volver»; Escape lo cierra, Tab no se sale y al cerrar el foco vuelve a la tarjeta. El botón de la tarjeta «Ahora» deja de ocupar todo el ancho desde 641 px.

### 7.24 Filtros por estado y recorrido guiado (v1.11, spec 14)

**Tarjetas de estado del tablero.** Rejilla de tarjetas de `--ancho-filtro-estado` mínimo y `--alto-filtro-estado` de alto, una por estado con tareas más «Mostrar todas». Cada una: barra izquierda, icono y cifra (Big Shoulders, `--texto-filtro-cifra`) del color del estado, y el nombre en `--color-texto-suave`. La elegida se rellena con el color del estado y su texto «sobre». Debajo, las tareas del estado elegido o todas agrupadas, cada grupo con un punto de su color. Reemplaza a los grupos plegables. Los chips del staff llevan el mismo icono y un borde izquierdo de color.

**Recorrido guiado.** Velo `--color-velo-recorrido` sobre toda la pantalla con un recorte del tamaño de la parte explicada (margen `--margen-foco-recorrido`, contorno lima). Tarjeta blanca de `--ancho-recorrido` debajo de la parte si cabe, si no encima: «Paso N de M», título en Big Shoulders, texto, puntos de avance y botones Saltar, Atrás y Siguiente/Listo. Cinco pasos por perfil. No hay más marcas «Por confirmar con el cliente» (§7.18 queda retirado).

### 7.25 Ficha del lugar y bienvenida (v1.12, spec 15)

**Ficha del lugar.** Al inicio de la hoja del lugar: bloque `--color-superficie-alta` con un círculo negro y el icono de mapa en lima, la referencia en negrita (o «Todavía no tiene referencia») y si está ubicado. El administrador ve «Agregar/Editar referencia», que abre el campo en el mismo bloque. En el detalle de cada tarea, la referencia va debajo del lugar con el icono de mapa.

**Bienvenida.** Logo arriba, pila de tarjetas, tres beneficios con icono lima en un círculo `--color-riel-franja` y el botón abajo, repartidos en toda la altura. Con menos de 720 px de alto se ocultan los beneficios.

### 7.26 Prioridad, buscador, «Mi día» y cómo llegar (v1.13, spec 16)

**Prioridad.** Marca de contorno: «Prioridad alta» con borde de 2 px y texto `--color-vencida` e icono de dos flechas hacia arriba; «Prioridad baja» con borde `--color-borde-control`, texto suave y una flecha hacia abajo, solo en el detalle. Las completadas no la muestran. En el formulario, `segmentos` de tres opciones (Alta, Normal, Baja). En el tablero, si hay tareas altas sin completar, la primera tarjeta de estado es «Prioridad alta» con el mismo rojo; filtra, no reordena (R22).

**Buscador.** Píldora de `--alto-tactil` con lupa a la izquierda y, cuando hay texto, «Borrar búsqueda» de 44 px a la derecha; debajo «N resultados». Sin resultados: bloque con borde punteado «Nada coincide con «…»». En el tablero va encima de las tarjetas de estado y se combina con ellas; en «Mis tareas», encima de los chips. Escape borra.

**«Mi día».** Con «Mostrar todas», las tareas del staff van en secciones «Vencidas y atrasadas» (punto rojo), «En la próxima hora» (amarillo), «Hoy» (morado) y «Más adelante» (gris), con su cuenta. Con un filtro, la lista va plana.

**Cómo llegar.** Etiqueta «Cómo llegar» con la nota «se abre en otra app» y tres botones secundarios iguales en una fila (Google Maps, Apple Maps, Waze), a pie. Sale solo si el lugar está ubicado: en la ficha del lugar y en el detalle de la tarea.

### 7.27 Sin conexión (v1.14, spec 17)

**Aviso arriba.** Sin conexión, el staff ve el aviso `sin-conexion` de siempre (icono y texto, fijo para que el lector no lo repita con cada toque): «Sin conexión. Puedes seguir marcando pasos: se guardan en este celular». Debajo, si hay cambios sin enviar, un aviso `atencion` (rol status): «N cambios por enviar. Se envían solos cuando vuelva la conexión». Con conexión, ese aviso sale solo si el envío tarda más de 1,5 s: «Enviando…» con el icono de carga, o «Se vuelve a intentar solo». El administrador ve «No puedes guardar cambios hasta que vuelva».

**Detalle de la tarea.** Sin conexión los pasos y las observaciones siguen activos y responden al instante. El botón fijo dice «Para finalizar necesitas conexión» y queda desactivado. Si el servidor no acepta un cambio al enviarlo, aviso flotante de error «No se guardó un cambio: motivo». En Perfil, con cambios pendientes, un aviso `atencion` dice cuántos son y «Cerrar sesión» pide confirmar («Cerrar sesión igual» / «Cancelar»).

### 7.28 Reportar un problema (v1.15, spec 18)

**Staff.** En el detalle de la tarea, debajo de «Finalizar», el botón secundario «Reportar un problema» (con el icono `problema`) abre una `Hoja` con un campo «Qué pasó», un contador «N de 300» que cuenta lo que se va a mandar (sin espacios de más) y los botones «Enviar aviso» y «Cancelar». Si algo no se puede (sin conexión o ya hay 5 avisos sin ver) el botón queda desactivado y una línea debajo dice por qué. Arriba de ese botón, «Tus avisos» lista cada aviso con borde rojo si no lo han visto, con icono y texto: «Todavía sin ver» o «Visto por un administrador».

**Administrador.** La marca `problema` («Con problema», fondo rojo, icono y texto) aparece en la tarjeta y en el encabezado del detalle mientras haya un aviso sin ver y la tarea no esté completada. En «Necesita tu atención» el aviso va primero y dice quién lo escribió y qué dijo. En el detalle, «Problemas reportados» muestra cada aviso con el nombre, la hora y el botón «Marcar como visto» (44 px).

## 8. Accesibilidad

Todos los valores se calcularon con la fórmula de contraste de WCAG 2.1, para los dos temas.

**Tema claro**

| Par | Contraste | Mínimo |
| --- | --- | --- |
| `--color-texto` sobre `--color-fondo` | 18,24:1 | 4,5:1 |
| `--color-texto` sobre `--color-superficie` | 20,02:1 | 4,5:1 |
| `--color-texto` sobre `--color-superficie-alta` | 16,67:1 | 4,5:1 |
| `--color-texto-suave` sobre `--color-superficie` | 7,08:1 | 4,5:1 |
| `--color-texto-suave` sobre `--color-fondo` | 6,45:1 | 4,5:1 |
| `--color-texto-suave` sobre `--color-superficie-alta` | 5,90:1 | 4,5:1 |
| `--color-acento` sobre `--color-superficie` | 8,54:1 | 4,5:1 |
| `--color-acento` sobre `--color-fondo` | 7,78:1 | 4,5:1 |
| `--color-sobre-acento` sobre `--color-acento` | 8,54:1 | 4,5:1 |
| `--color-borde-control` sobre `--color-superficie` | 4,59:1 | 3:1 |
| `--color-borde-control` sobre `--color-fondo` | 4,18:1 | 3:1 |
| `--color-borde-control` sobre `--color-superficie-alta` | 3,82:1 | 3:1 |
| `--color-acento` sobre `--color-borde` (barra de progreso) | 5,99:1 | 3:1 |
| No asignado (texto sobre su fondo) | 7,87:1 | 4,5:1 |
| Pendiente (blanco sobre morado) | 8,54:1 | 4,5:1 |
| En ejecución (tinta sobre lima) | 13,27:1 | 4,5:1 |
| Completada (blanco sobre verde) | 6,52:1 | 4,5:1 |
| Vencida (blanco sobre rojo) | 6,54:1 | 4,5:1 |
| Por vencer (tinta sobre ámbar) | 13,01:1 | 4,5:1 |
| `--color-vencida` sobre `--color-superficie` (borde de tarjeta) | 6,54:1 | 3:1 |
| Blanco sobre `--color-franja` | 20,54:1 | 4,5:1 |
| `--color-sobre-franja-suave` sobre `--color-franja` | 9,78:1 | 4,5:1 |
| `--color-acento-franja` (lima) sobre `--color-franja` | 13,61:1 | 4,5:1 |
| `--color-acento-franja` sobre `--color-riel-franja` (barra de progreso) | 10,08:1 | 3:1 |

**Tema oscuro**

| Par | Contraste | Mínimo |
| --- | --- | --- |
| `--color-texto` sobre `--color-fondo` | 17,66:1 | 4,5:1 |
| `--color-texto` sobre `--color-superficie` | 16,69:1 | 4,5:1 |
| `--color-texto` sobre `--color-superficie-alta` | 15,03:1 | 4,5:1 |
| `--color-texto-suave` sobre `--color-fondo` | 9,32:1 | 4,5:1 |
| `--color-texto-suave` sobre `--color-superficie` | 8,80:1 | 4,5:1 |
| `--color-texto-suave` sobre `--color-superficie-alta` | 7,93:1 | 4,5:1 |
| `--color-acento` sobre `--color-fondo` | 8,10:1 | 4,5:1 |
| `--color-acento` sobre `--color-superficie` | 7,65:1 | 4,5:1 |
| `--color-sobre-acento` sobre `--color-acento` | 8,29:1 | 4,5:1 |
| `--color-borde-control` sobre `--color-fondo` | 5,67:1 | 3:1 |
| `--color-borde-control` sobre `--color-superficie` | 5,36:1 | 3:1 |
| `--color-borde-control` sobre `--color-superficie-alta` | 4,82:1 | 3:1 |
| `--color-acento` sobre `--color-borde` (barra de progreso) | 5,16:1 | 3:1 |
| No asignado (texto sobre su fondo) | 9,25:1 | 4,5:1 |
| Pendiente (tinta sobre morado claro) | 8,29:1 | 4,5:1 |
| En ejecución (tinta sobre lima) | 13,27:1 | 4,5:1 |
| Completada (tinta sobre verde claro) | 11,06:1 | 4,5:1 |
| Vencida (tinta sobre rojo claro) | 7,18:1 | 4,5:1 |
| Por vencer (tinta sobre ámbar) | 13,01:1 | 4,5:1 |
| `--color-vencida` sobre `--color-superficie` (borde de tarjeta) | 6,62:1 | 3:1 |

No se usan, porque no cumplen: el lima sobre blanco (1,51:1) y el ámbar sobre blanco (1,54:1) como texto o borde; el borde `--color-borde` (1,43:1) nunca se usa como borde de un control. El lima sí se usa sobre negro, donde da 13,61:1.

Además:

- **Foco visible** en todo elemento interactivo, en los dos temas: anillo de 3 px en `--color-acento` con 2 px de separación. Sobre los bloques negros del tema claro, el anillo va en `--color-acento-franja`.
- **Áreas táctiles** de al menos 44 × 44 px; botones principales y filas de checklist de 48 px.
- **Ningún estado depende solo del color:** todos llevan icono y texto.
- **Formularios:** todo campo tiene etiqueta visible; los errores se asocian con `aria-describedby`.
- **Avisos** con `role="status"` o `role="alert"`.
- **Movimiento reducido:** con `prefers-reduced-motion`, sin transiciones ni desplazamientos.
- **Barra inferior (v1.2):** `--color-franja` sobre `--color-acento-franja` (píldora activa) da 13,61:1, y `--color-sobre-franja-suave` sobre `--color-franja` da 9,78:1.
- **Texto mínimo:** 14 px para texto informativo, 12 px solo en la barra inferior.

## 9. Identidad del Interact2Hack

- El logo va solo sobre la franja negra `--color-franja`, nunca sobre un fondo claro, a un ancho mínimo de 96 px y con un margen de protección igual a la altura del «2».
- No se deforma, no se rota ni se le cambian los colores.
- Los colores de marca se usan con los roles de §5.1: morado profundo para la acción, lima para «En ejecución» y, sobre negro, como acento.
- El logo va en blanco sobre la franja negra en los dos temas.
- **Icono de la app (v1.10, spec 13).** Donde el logo no cabe a 96 px (pestaña del navegador, pantalla de inicio del celular) va el monograma «I2H» en Big Shoulders Display 900, blanco con el «2» lima (`--color-acento-franja`), centrado sobre `--color-franja`. En los iconos de 192 y 512 px ocupa el 70 % del ancho para que Android pueda recortarlo en círculo. Archivos en `public/iconos/`.

## 10. Reglas para el agente

**DEBE:**

- Leer este archivo antes de cualquier tarea que toque la interfaz.
- Usar solo los tokens de §5, por su nombre, y probar cada pantalla en los dos temas.
- Mostrar cada estado de una tarea con la Insignia de estado (icono y texto).
- Deshabilitar «Finalizar tarea» hasta que todos los pasos estén marcados, y escribir cuántos faltan.
- Pedir confirmación con la Ventana de §7.7 antes de completar una tarea.
- Mostrar el aviso de §7.6 cuando falte menos de 1 hora, cuando no haya conexión y cuando el administrador asigne dos tareas a la misma hora.
- Deshabilitar el marcado de pasos, guardar y finalizar cuando no haya conexión, con el motivo escrito (R27).
- Diseñar y probar primero a 390 px.
- Mantener el orden y los grupos del tablero de §6.
- Animar solo `transform` y `opacity`, con los tokens de §5.5, y probar cada animación con «reducir movimiento» activado.
- Devolver el foco al botón que abrió una Hoja cuando esta se cierra.
- Poner la marca «Por confirmar con el cliente» (§7.18) donde se aplique un supuesto del PRD que siga abierto.
- Mostrar al asignar responsables solo al staff disponible a la hora de vencimiento, y decir «Nadie está disponible a esa hora» cuando no haya nadie (R5).
- Escribir el motivo junto a cada botón deshabilitado de editar o eliminar.

**NO DEBE:**

- Escribir colores, fuentes o tamaños literales fuera del archivo de tokens.
- Usar lima o ámbar como color de texto o de borde sobre fondo claro (sobre negro, el lima sí).
- Bloquear la asignación cuando hay dos tareas a la misma hora: solo se avisa (R29).
- Crear un sexto estado para «Sin responsables»: es una marca.
- Usar Big Shoulders Display por debajo de 28 px.
- Añadir sombras, degradados o animaciones que no estén en §5.5.
- Usar emojis o símbolos de texto como iconos: solo los círculos de §5.6.
- Usar un deslizador para confirmar.
- Abrir una Hoja encima de otra: se cambia el contenido de la misma Hoja.
- Presentar el Mapa como ubicación real de las personas.
- Instalar librerías de estilos o de componentes.
- Cambiar textos de la herramienta: vienen del PRD y de las specs.

## 11. Criterios verificables de diseño

| Id | Criterio | Cómo se verifica |
| --- | --- | --- |
| D-01 | No hay colores hexadecimales fuera del archivo de tokens. | `grep -rnE "#[0-9a-fA-F]{3,8}\b" src --include=*.css --include=*.tsx \| grep -v tokens.css` no devuelve nada. |
| D-02 | No hay `font-family` fuera del archivo de tokens. | `grep -rn "font-family" src \| grep -v tokens.css` no devuelve nada. |
| D-03 | Toda tarea muestra su estado con icono y texto. | En el navegador, cada Tarjeta de tarea tiene una Insignia con texto visible. |
| D-04 | Los cinco estados usan los colores de §5.1. | Con una tarea de cada estado, el color de fondo calculado de su Insignia coincide con el token. |
| D-05 | «Finalizar tarea» está deshabilitado con pasos sin marcar y dice cuántos faltan. | Con 2 de 5 pasos marcados, el botón está deshabilitado y muestra «Faltan 3 pasos». |
| D-06 | Finalizar abre la Ventana de confirmación. | Al presionar «Finalizar tarea» con todo marcado aparece la ventana; Esc la cierra y el foco vuelve al botón. |
| D-07 | Todo elemento interactivo tiene foco visible. | Recorrer la pantalla con Tab: cada elemento muestra el anillo de foco. |
| D-08 | Las áreas táctiles miden al menos 44 px; los botones principales y las filas de checklist, 48 px. | En las herramientas del navegador, esos elementos miden lo indicado de alto. |
| D-09 | No hay desplazamiento horizontal a 390 px. | `document.documentElement.scrollWidth` es 390 en una ventana de 390 px. |
| D-10 | El tablero muestra los grupos en el orden de §6, con las completadas plegadas. | Con tareas de todos los estados, el orden en pantalla es el de §6 y Completadas aparece cerrado. Una sin asignar a 30 minutos de vencer sale en Próximas a vencer. |
| D-11 | A una tarea con menos de 1 hora se le muestra el aviso arriba, con `role="status"`. | Con una tarea que vence en 30 minutos, el aviso ámbar aparece en la parte superior y tiene ese atributo. |
| D-12 | Sin conexión: aviso arriba, y marcar pasos, guardar y finalizar deshabilitados con el motivo escrito. | En las herramientas del navegador, poner la red en «Sin conexión»: aparece el aviso y los controles se deshabilitan. |
| D-13 | Cada par de §8 cumple su contraste mínimo, en el tema claro y en el oscuro. | Con las herramientas de contraste del navegador, en cada tema, cada par tiene al menos el valor de la tabla. |
| D-14 | Big Shoulders Display solo se usa en 28 px o más y en mayúsculas. | En las herramientas del navegador, todo texto con esa fuente calculada mide 28 px o más. |
| D-15 | Con movimiento reducido no hay transiciones. | Activar «reducir movimiento» en el sistema: las duraciones calculadas son 0. |
| D-16 | El logo está sobre la franja negra y mide al menos 96 px de ancho. | En el navegador, el logo está dentro de un contenedor con `--color-franja` y su ancho es 96 px o más. |
| D-17 | No hay sombras ni degradados decorativos. | `grep -rnE "box-shadow\|gradient" src \| grep -v tokens.css` no devuelve nada (el anillo de foco no usa sombra). |
| D-18 | El teléfono de un compañero es un enlace `tel:` de al menos 44 × 44 px. | En el navegador, el enlace tiene `href` que empieza con `tel:` y esa área táctil. |
| D-19 | La tarea muestra el tiempo restante hasta su hora límite al abrirla. | Al abrir una tarea que vence en 30 minutos, se ve el contador. |
| D-20 | Existen los dos temas, y todos los tokens de color tienen valor en ambos. | `tokens.css` tiene un bloque `:root` y un bloque `[data-tema="oscuro"]` con los mismos nombres de token. |
| D-21 | El tema sigue la preferencia del sistema y el usuario lo puede cambiar. | Con el sistema en oscuro, la herramienta abre en oscuro; en Perfil, elegir «Claro» la cambia y la elección sigue al recargar. |
| D-22 | Una tarea vencida sin responsables muestra la marca «Sin responsables» y está en el grupo Vencidas. | Con una tarea sin asignar cuya hora ya pasó, aparece en Vencidas con insignia «Vencida» y la marca. |
| D-23 | Al asignar a un estudiante que ya tiene una tarea a la misma hora, aparece el aviso de atención y el botón de guardar sigue activo. | Asignar dos tareas que vencen a la misma hora al mismo estudiante. |
| D-24 | En el tema claro, la barra inferior del celular y el panel de indicadores son negros. | En el navegador, su fondo calculado es el de `--color-franja`. |
| D-25 | Al crear un usuario, el administrador puede elegir cómo se entregan las credenciales. | En el formulario aparecen las opciones «Enviar por correo» y «Se las doy yo». |
| D-26 | No hay emojis ni símbolos de texto como iconos, y los de estado, marca y aviso son círculos. | Revisar el código: cada icono es un SVG de §5.6. Solo parpadea el punto de «En ejecución», y con movimiento reducido no parpadea. |
| D-27 | La Barra inferior es una píldora negra flotante y el destino activo lleva la píldora lima. | A 390 px, la barra está separada de los bordes, su fondo calculado es `--color-franja` y el destino con `aria-current="page"` tiene fondo `--color-acento-franja`. |
| D-28 | El botón «Crear» solo aparece para el administrador y abre la Hoja «Nueva tarea». | Entrar como staff: no hay botón «Crear». Entrar como administrador y tocarlo: aparece un `role="dialog"` con el título «Nueva tarea». |
| D-29 | La Hoja se cierra con la X, con Esc, tocando el fondo y arrastrándola hacia abajo, y devuelve el foco. | Probar las cuatro formas; después de cada una, el foco está en el botón que la abrió. |
| D-30 | Al crear una tarea o finalizarla aparece el Aviso superior y se va solo. | Crear una tarea: aparece «Tarea creada» con `role="status"` y desaparece a los 3 s. |
| D-31 | Los grupos del tablero se pliegan con un botón con `aria-expanded`. | Tocar el encabezado de un grupo cambia `aria-expanded` y muestra u oculta sus tarjetas. |
| D-32 | Las animaciones usan solo `transform` y `opacity` y los tokens de §5.5. | `grep -nE "transition|animation" src/styles/app.css` solo menciona `transform`, `opacity` o los tokens de movimiento (además de los colores al tocar). |
| D-33 | Con movimiento reducido, nada se desliza ni gira y las cifras aparecen con su valor. | Con «reducir movimiento» activado, las duraciones calculadas son 0 y las cifras del tablero muestran su valor final de inmediato. |
| D-34 | «Entrar» está deshabilitado sin correo válido y contraseña, y un error no dice cuál de los dos falló. | Con el formulario vacío el botón está deshabilitado; con una contraseña mala aparece «Correo o contraseña incorrectos.». |
| D-35 | A 1024 px o más, la navegación es un menú lateral a la izquierda y no hay desplazamiento horizontal. | A 1280 px, la caja de `.barra-inferior` empieza en x = 0, mide `--ancho-menu` de ancho y casi todo el alto; `scrollWidth` es 1280. |
| D-36 | Con dos administradores, el que no edita ve la marca «En edición por [nombre]» y no puede editar. | Abrir dos pestañas con administradores distintos; editar en una: en la otra aparece la marca y «Editar» está deshabilitado con el motivo. |
| D-37 | El Mapa dice que es idea nuestra y no ubicación en tiempo real. | En la pantalla Mapa se ve la nota de §7.18 debajo del título. |
| D-38 | Al asignar, solo aparece el staff disponible a la hora de vencimiento. | Con una tarea que vence a las 03:00, no aparece nadie y se ve «Nadie está disponible a esa hora». |
| D-39 | Una vencida que el estudiante ya empezó lleva la marca «Atrasada» y él puede seguir marcando y finalizar; los demás no (v1.4). | Con una tarea en ejecución que vence, el que la empezó ve «Atrasada» y casillas activas; otro responsable ve el motivo escrito y las casillas deshabilitadas. |
| D-40 | Una completada se puede reabrir con fecha futura y vuelve a pendiente con la marca «Reabierta» (v1.4). | En el detalle de una completada, «Reabrir» abre el formulario; con una fecha pasada sale el error en el campo; con una futura la tarjeta queda Pendiente con «Reabierta». |
| D-41 | Un usuario no se borra: se desactiva y se puede reactivar (v1.5). | En la ficha dice «Desactivar usuario»; al confirmar, la persona pasa a «Desactivados» con su marca y su ficha solo ofrece «Reactivar». |
| D-42 | Equipo muestra quién está disponible el día elegido, ordenado por hora (v1.5). | Con «Hoy» elegido salen los del día con su rango; al tocar otro chip cambia la lista; sin nadie se lee «Nadie del staff está disponible ese día.». |
| D-43 | Cada usuario cambia su nombre y su foto, y el avatar muestra la foto en todas las pantallas (v1.5). | Poner una foto en Perfil: el avatar del Perfil, de Equipo y de las tareas la muestran; «Quitar foto» vuelve a las iniciales. |
| D-44 | El mapa 3D abre sobre la USFQ con los edificios en 3D y un marcador por lugar ubicado (v1.6). | A 390 px, la vista «Mapa 3D» muestra el campus inclinado y los marcadores con nombre, icono y estado; cada marcador mide 44 px de alto o más. |
| D-45 | El color del marcador sigue al estado más urgente del lugar y siempre lleva texto (v1.6). | Con una vencida y una por vencer en el mismo lugar, el marcador es rojo y dice «1 vencida»; al completar la vencida pasa a amarillo «1 por vencer». |
| D-46 | Si el mapa no carga, la app sigue en la vista «Lista» con un aviso (v1.6). | Bloquear las teselas de OpenFreeMap: sale «El mapa base no cargó.» y se ve el plano de bloques. |
| D-47 | El administrador ubica un lugar tocando el mapa, solo dentro del campus (v1.6). | «Ubicar en el mapa», tocar el campus: el marcador aparece ahí y queda tras recargar; tocar lejos del campus muestra el error y no guarda. |
| D-48 | El inicio animado muestra los avisos que caen y el logo que se enfoca, y se salta con un toque (v1.7). | Abrir la app: a mitad de camino se ven avisos cayendo y el logo borroso; al final, el logo nítido con la pila debajo. Tocar la pantalla lleva a la bienvenida antes de 1,8 s. Con movimiento reducido, solo el logo. |
| D-49 | El destino activo de la barra lleva su icono relleno (v1.7). | En Mis tareas, el icono de Mis tareas es un círculo negro con el dibujo en lima; Historial y Perfil van solo con trazo. |
| D-50 | La barra se esconde al bajar y vuelve al subir, y tocar el destino activo sube al inicio (v1.7). | En una lista larga, bajar: la barra sale por abajo; subir un poco: vuelve. Tocar el destino activo: la pantalla sube arriba. |
| D-51 | Mis tareas abre con una tarjeta «Ahora» que dice qué hacer y cuántos pasos faltan (v1.8). | Con una tarea en ejecución con 1 de 4 pasos: la tarjeta negra dice «Sigue con «…»», el anillo «1/4», «Te faltan 3 de 4 pasos» y el botón lima «Continuar» abre la tarea. Sin tareas dice «Estás al día». |
| D-52 | El paso que sigue se distingue y el botón dice cuánto falta (v1.8). | En el detalle, el primer paso sin marcar lleva «Sigue»; el botón dice «Faltan 3 pasos para finalizar» y, con todo marcado, «Finalizar tarea». |
| D-53 | Varias tareas por vencer dan un solo aviso, que filtra al tocarlo (v1.8). | Con 3 por vencer sale un solo aviso amarillo «3 tareas vencen…»; tocar «Ver» deja el chip «Por vencer» activo y la lista a la vista. |
| D-54 | El tablero abre con «Necesita tu atención», con qué hacer en cada caso (v1.8). | Con una vencida, una sin responsables y una por vencer sin empezar, salen en ese orden con su motivo y acción; tocar una abre su detalle; sin casos dice «Todo en orden». |
| D-55 | La guía sale una vez y la leyenda explica cada estado (v1.8). | Primera vez en el dispositivo: sale la guía de 3 pasos; tras «Entendido» no vuelve al recargar. «Ayuda» abre la leyenda con cada insignia; desde Perfil se reabre la guía. |
| D-56 | El mapa explica sus colores y lista los lugares por urgencia (v1.9). | Debajo del mapa 3D se lee «Qué significa cada color» con seis píldoras y «Lugares» empieza por el lugar con vencidas, con «1 vencida» en texto. |
| D-57 | «Ver» lleva al lugar en el mapa (v1.9). | Tocar «Ver» en Casa Blanca: el mapa se mueve hasta su marcador, que queda resaltado y encima de los demás. |
| D-58 | La vista «Lista» habla con palabras (v1.9). | Cada lugar dice «1 vencida», «2 por vencer», etc., y su borde toma el color del estado más urgente. |
| D-59 | En tablet el detalle se ve completo y en horizontal oscurece lo de atrás (v1.9). | A 768 px el detalle ocupa toda la pantalla, centrado; a 1024 px sale a la derecha sobre un fondo oscuro que lo cierra al tocarlo. |
| D-60 | Ningún ancho entre 360 y 1366 px tiene desplazamiento horizontal ni controles menores a 44 px (v1.9). | Barrido con Playwright en 12 tamaños, vertical y horizontal, por Mis tareas, detalle, Perfil, leyenda, tablero, mapa, Equipo y nueva tarea. |
| D-62 | Ninguna pantalla muestra «Por confirmar» ni códigos internos (v1.11). | `e2e/rediseno.spec.ts`. |
| D-63 | Un toque en una tarjeta de estado deja solo esas tareas (v1.11). | Tocar «Pendientes»: queda una tarjeta; «Mostrar todas» vuelve a tres. |
| D-64 | El recorrido alumbra cada parte y se salta (v1.11). | Primera vez: velo con recorte, «Paso 1 de 5», Escape lo cierra y no vuelve a salir. |
| D-65 | Tocar un lugar muestra su ficha con la referencia (v1.12). | En el mapa, tocar «Casa Blanca»: la hoja empieza con la referencia y, para el admin, «Editar referencia». |
| D-66 | La bienvenida no deja espacio muerto (v1.12). | A 390×844 ningún hueco entre bloques mide más de un tercio de la pantalla. |
| D-67 | La prioridad alta se ve y se filtra sin cambiar el orden (v1.13). | La tarjeta «Probar el sonido» dice «Prioridad alta» con icono; tocar la tarjeta de estado «Prioridad alta» deja solo esa. |
| D-68 | Buscar da respuesta en cada caso (v1.13). | Escribir «SONIDO» dice «1 resultado»; «zzz» dice «Nada coincide con «zzz»»; «Borrar búsqueda» mide 44 px. |
| D-69 | «Mi día» agrupa por tiempo (v1.13). | Como staff con «Mostrar todas», salen los títulos «Vencidas y atrasadas» y «Hoy» con su cuenta. |
| D-70 | Cómo llegar abre la app de mapas (v1.13). | En la ficha de Casa Blanca hay tres enlaces con `target="_blank"` y `rel="noopener noreferrer"`; caben en una fila a 390 px. |
| D-71 | Sin conexión se sigue marcando y se ve cuánto falta enviar (v1.14). | Con el modo avión, marcar un paso: queda marcado y arriba dice «1 cambio por enviar», con icono, en una sola fila. |
| D-72 | Finalizar dice por qué no se puede sin conexión (v1.14). | Sin conexión y con todos los pasos marcados, el botón dice «Para finalizar necesitas conexión» y está desactivado. |
| D-73 | La app abre sin conexión (v1.14). | Abrir la app una vez con internet, activar el modo avión y volver a abrirla: carga y muestra las tareas de la última vez. |
| D-74 | Un problema se avisa con texto corto y no cambia la tarea (v1.15). | En una tarea en ejecución, tocar «Reportar un problema», escribir y enviar: el estado de la tarea sigue igual y el aviso aparece en «Tus avisos». |
| D-75 | El administrador ve el problema sin buscarlo (v1.15). | Tras un aviso, el tablero muestra «Con problema» en la tarjeta y el aviso primero en «Necesita tu atención». |
| D-76 | Reportar pide conexión y lo dice (v1.15). | En modo avión, el botón «Reportar un problema» está desactivado y debajo dice «Para reportar un problema necesitas conexión.» |
| D-61 | La app tiene su icono «I2H» en la pestaña y al agregarla a la pantalla de inicio (v1.10). | `index.html` enlaza `favicon-32.png`, `apple-touch-icon.png` y `manifest.webmanifest`; el manifiesto se llama «Staff I2H» y trae los iconos de 192 y 512 px. |
