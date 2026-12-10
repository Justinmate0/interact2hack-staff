# E4 · Ejecución de tareas

Spec: `docs/specs/03-ejecutar-tarea-en-el-celular.md` · Prioridad: Must · Reglas: R10, R11, R14 a R16, R18, R21, R25, R26

## // H-10 · Ver mis tareas en el celular

Como persona del staff, quiero ver mis tareas con su lugar y hora límite, para saber qué sigue.

- **H-10.a** DADO que entré como staff, ENTONCES veo mis tareas con estado (icono y texto), título, lugar y hora límite, y puedo filtrarlas.
- **H-10.b** DADO que abro una tarea, ENTONCES veo cuánto tiempo falta para que venza (R21), mis compañeros de la tarea con su teléfono para llamar (R26) y mis observaciones.

## // H-11 · Marcar pasos y finalizar

Como persona del staff, quiero marcar los pasos y confirmar al terminar, para que el administrador sepa que está hecha.

- **H-11.a** DADO una tarea pendiente, CUANDO marco el primer paso, ENTONCES pasa a en ejecución (R10). Solo abrirla no la cambia.
- **H-11.b** DADO que tengo una tarea en ejecución, CUANDO intento marcar pasos de otra, ENTONCES no me deja y me dice cuál terminar primero (R11).
- **H-11.c** DADO que quedan pasos sin marcar, ENTONCES «Finalizar tarea» está deshabilitado y dice cuántos faltan (R14).
- **H-11.d** DADO que marqué todos los pasos, CUANDO presiono finalizar, ENTONCES la app pide confirmación y, si acepto, queda completada con mi nombre (R14, R16).
- **H-11.e** DADO una tarea completada, ENTONCES el staff no la reabre ni la desmarca; solo un administrador la puede reabrir (R14, R30, S-16, H-25).
- **H-11.f** DADO que escribo observaciones, ENTONCES las ve el administrador en el detalle de la tarea (R15).

## // H-12 · Tareas compartidas, vencidas y mi historial

- **H-12.a** DADO una tarea con varios responsables, CUANDO uno la está ejecutando, ENTONCES los demás la ven «en ejecución» con su nombre y no pueden marcar pasos (R16, S-12).
- **H-12.b** DADO una tarea vencida, ENTONCES la veo como vencida y no puedo marcar pasos; el motivo dice que un administrador debe cambiar la fecha (R20, S-02).
- **H-12.c** DADO que completé tareas, ENTONCES mi historial muestra solo las que completé yo (R25, S-23).
