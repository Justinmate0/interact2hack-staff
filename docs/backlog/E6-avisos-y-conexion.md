# E6 · Avisos y conexión

Specs: `03-ejecutar-tarea-en-el-celular` y `04-tablero-de-cumplimiento` · Prioridad: Must · Reglas: R19, R27

## // H-15 · Enterarme de lo que está por vencer

- **H-15.a** DADO que me falta menos de 1 hora para una tarea, ENTONCES el staff ve un aviso destacado arriba, dentro de la app (R19).
- **H-15.b** DADO que una tarea vence en exactamente 60 minutos, ENTONCES todavía no se avisa (límite de R19).

## // H-16 · Saber que no hay conexión

- **H-16.a** DADO que el dispositivo pierde la conexión, ENTONCES la app lo avisa y no deja marcar pasos, guardar ni finalizar hasta que vuelva (R27, S-21).
