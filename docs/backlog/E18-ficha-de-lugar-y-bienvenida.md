# E18 · Ficha del lugar con referencia y bienvenida más llena

Spec: `docs/specs/15-ficha-de-lugar-y-bienvenida.md` · Prioridad: Should (pedido de Justin el 10-dic) · Origen: «presionar alguna de las localizaciones y que te aparezca Casa Blanca, en el H100, al lado de la pagoda, una dirección así que se abre como un cuadro de texto» y «la bienvenida tiene espacio muerto».

## // H-52 · Ficha del lugar

- **H-52.a** DADO el mapa (3D o lista), CUANDO toco un lugar, ENTONCES se abre su ficha: nombre, la referencia escrita para llegar («Edificio H, junto a la pagoda»), si está ubicado en el mapa y sus tareas.
- **H-52.b** DADO un administrador, ENTONCES en la ficha puede escribir o cambiar la referencia (hasta 120 caracteres; vacía la quita). La base de datos solo deja hacerlo a administradores.
- **H-52.c** Sin referencia, la ficha dice «Todavía no tiene referencia» y al administrador le ofrece «Agregar referencia».
- **H-52.d** DADO el detalle de una tarea (staff y administrador), ENTONCES junto al lugar se lee su referencia, si tiene.

## // H-53 · Bienvenida sin espacio muerto

- **H-53.a** DADO la bienvenida en un celular de 390 × 844 o más alto, ENTONCES el contenido ocupa la pantalla (logo arriba, pila de tarjetas al medio, tres beneficios cortos con icono y el botón abajo), sin un hueco vacío de más de un tercio de la pantalla.
- **H-53.b** En tablet y escritorio el contenido queda centrado y no se estira.
