# E10 · Tareas atrasadas y reabrir una completada

Spec: `docs/specs/07-atrasadas-y-reabrir.md` · Prioridad: Must · Reglas: R9, R11, R12, R14, R20, R30 · Origen: N-17, N-18, S-27, S-28

## // H-24 · Terminar una tarea atrasada (C-06, N-17)

Como estudiante, quiero poder terminar una tarea que empecé antes de la hora límite, aunque la hora ya haya pasado, para no perder lo que ya hice.

- **H-24.a** DADO una tarea que vence y que yo ya había empezado (marqué algún paso antes de la hora), ENTONCES queda como «Vencida» con la marca «Atrasada» y puedo seguir marcando pasos y finalizarla.
- **H-24.b** DADO una tarea vencida que nadie empezó, ENTONCES sigue sin poder completarse (S-02) y dice que un administrador debe cambiarle la fecha.
- **H-24.c** DADO una atrasada que ejecuta otra persona, ENTONCES la veo en solo lectura con el nombre de quien la termina.
- **H-24.d** DADO que la base de datos recibe un paso marcado de una vencida que ese usuario no había empezado, ENTONCES lo rechaza (H-19).
- **H-24.e** DADO el tablero del administrador, ENTONCES las atrasadas salen en su propio grupo «Atrasadas», justo después de «Vencidas», y cuentan como vencidas en el indicador.
- **H-24.f** DADO una atrasada, CUANDO un administrador le cambia la fecha o los responsables, ENTONCES vuelve a pendiente conservando los pasos (R20, S-22).
- **H-24.g** DADO que el estudiante finaliza una atrasada, ENTONCES pasa a completada igual que cualquier otra (R14).
- **H-24.h** DADO que tengo una atrasada, ENTONCES puedo empezar otra tarea (no cuenta para R11, S-27).

## // H-25 · Reabrir una tarea completada (C-07, N-18)

Como administrador, quiero reabrir una tarea que quedó mal hecha, para aclarar las instrucciones y que el staff la repita.

- **H-25.a** DADO una tarea completada, ENTONCES su detalle de administrador tiene el botón «Reabrir».
- **H-25.b** DADO que reabro, ENTONCES debo elegir una fecha y hora futuras; puedo escribir una aclaración opcional.
- **H-25.c** DADO que confirmo, ENTONCES la tarea vuelve a pendiente con los mismos responsables y todos los pasos desmarcados (S-28).
- **H-25.d** DADO que escribí una aclaración, ENTONCES se agrega a las indicaciones de la tarea y las observaciones del staff se conservan.
- **H-25.e** DADO una tarea reabierta, ENTONCES su tarjeta lleva la marca «Reabierta».
- **H-25.f** DADO un usuario staff, ENTONCES la base de datos no le deja reabrir (solo administradores, R1).
- **H-25.g** DADO una tarea que no está completada, ENTONCES no se puede reabrir.
