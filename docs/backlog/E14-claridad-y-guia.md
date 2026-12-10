# E14 · Claridad: qué me toca, qué falta y qué significa cada cosa

Spec: `docs/specs/11-claridad-y-guia.md` · Prioridad: Must (pedido de Justin el 9-dic tras probar la app: «todo es bastante complejo: las notificaciones, qué me toca hacer, qué no y qué falta») · Origen: DESIGN §3, S-32

## // H-36 · Saber qué me toca ahora (staff)

Como persona del staff, quiero ver arriba de todo la única cosa que tengo que hacer ahora, para no tener que leer toda la lista.

- **H-36.a** DADO Mis tareas, ENTONCES arriba hay una tarjeta «Ahora» con una sola tarea y un solo botón, en este orden de prioridad: la que estoy ejecutando («Sigue con…», «Continuar»), una atrasada que empecé («Termina…», «Terminar»), y la que puedo empezar que vence antes («Lo siguiente…», «Empezar»).
- **H-36.b** La tarjeta dice cuántos pasos faltan («Te faltan 2 de 4 pasos») y cuánto tiempo queda, con un anillo de avance.
- **H-36.c** DADO que no tengo nada que hacer, ENTONCES dice «Estás al día» y explica cuándo volverá a haber algo; si tengo tareas pero ninguna la puedo hacer yo ahora, explica por qué.
- **H-36.d** Tocar el botón abre esa tarea.

## // H-37 · Que en la tarea se entienda qué sigue y qué falta

- **H-37.a** DADO el detalle de una tarea que puedo hacer, ENTONCES el primer paso sin marcar lleva la marca «Sigue» y se distingue de los demás.
- **H-37.b** DADO que faltan pasos, ENTONCES el botón de abajo dice «Faltan N pasos» (deshabilitado); cuando no falta ninguno, dice «Finalizar tarea».
- **H-37.c** DADO que no puedo marcar sus pasos, ENTONCES el motivo sale arriba de los pasos en un recuadro con icono, en lenguaje simple, y dice qué hacer. Si tampoco la puedo finalizar, no sale el botón de finalizar (salvo sin conexión).

## // H-38 · Avisos que no abruman

- **H-38.a** DADO una o varias tareas por vencer, ENTONCES sale un solo aviso que las resume («2 tareas vencen en menos de 1 hora») en vez de uno por tarea; con una sola, dice su nombre.
- **H-38.b** DADO el aviso resumido en Mis tareas, CUANDO lo toco, ENTONCES la lista se filtra a «Por vencer».
- **H-38.c** El aviso de falta de conexión tiene prioridad y va primero.

## // H-39 · Lo que necesita al administrador

Como administrador, quiero ver arriba del tablero lo que necesita una decisión mía, con qué hacer en cada caso.

- **H-39.a** DADO el tablero, ENTONCES arriba hay una tarjeta «Necesita tu atención» con las tareas que piden una acción, ordenadas: vencidas sin terminar («Cámbiale la fecha o reasígnala»), sin responsables («Asígnala a alguien del staff»), por vencer sin empezar («Vence en 20 min y nadie la empezó»); las atrasadas van al final como seguimiento.
- **H-39.b** Se ven las tres primeras y «Ver las N» despliega el resto. Tocar una abre su detalle.
- **H-39.c** DADO que nada necesita al administrador, ENTONCES dice «Todo en orden» con el icono de éxito.

## // H-40 · Aprender la app sin manual

- **H-40.a** DADO la primera vez que entro en este dispositivo, ENTONCES una guía de tres pasos explica cómo funciona para mi perfil, con «Siguiente», «Saltar» y puntos de avance; no vuelve a salir sola.
- **H-40.b** DADO Perfil, ENTONCES «Ver la guía otra vez» la abre.
- **H-40.c** DADO Mis tareas o el tablero, ENTONCES el botón «Ayuda» abre «¿Qué significa cada estado?»: una hoja con cada estado, su icono y qué hacer en él.
- **H-40.d** Todo respeta «reducir movimiento», se puede usar con teclado y lector de pantalla, y los controles miden 44 px o más.
