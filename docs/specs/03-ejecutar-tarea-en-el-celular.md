# Spec 03 · Ejecutar una tarea en el celular

Rama: `spec/03-ejecutar-tarea-en-el-celular` · Backlog: `docs/backlog/E4-ejecucion-de-tareas.md` y `E6-avisos-y-conexion.md` · Épicas E4 y E6 (Must)

## // Historia

Como persona del staff quiero ver mis tareas en el celular, marcar los pasos y confirmar al terminar, para que el administrador sepa que está hecha. Quiero un aviso cuando falte menos de una hora y saber cuándo no hay conexión.

## // Reglas del PRD que cubre

R10 (primer paso = en ejecución), R11 (una tarea en ejecución a la vez, S-19), R14 (finalizar con todos los pasos y confirmación, S-16), R15 (observaciones), R16 (varios responsables, S-12), R18, R19 (por vencer), R20 (vencida no se completa, S-02), R21 (contador), R24, R25 (historial, S-23), R26 (teléfono de compañeros), R27 (sin conexión, S-21).

## // Criterios

H-10.a y H-10.b, H-11.a a H-11.f, H-12.a a H-12.c, H-15.a y H-15.b, H-16.a y H-16.b (esta última: sin conexión no se pueden marcar pasos).

## // Pantallas

| Pantalla | Wireframe | Captura |
| --- | --- | --- |
| Mis tareas | `wireframes/01-mis-tareas.svg` | `capturas/01-mis-tareas.png`, `07-luis-vencida.png`, `09-sin-conexion.png` |
| Detalle de tarea | `wireframes/02-detalle-tarea.svg` | `capturas/02-detalle-tarea.png`, `03-primer-paso-marcado.png`, `08-vencida-sin-marcar.png` |
| Confirmar finalización | `wireframes/03-confirmar.svg` | `capturas/04-confirmar.png`, `05-tarea-finalizada.png` |
| Historial | sin wireframe propio | `capturas/06-historial.png` |

Componentes de `DESIGN.md`: Tarjeta de tarea, Insignia de estado (siempre icono y texto), Aviso superior, Casilla de paso, Barra de progreso, Barra inferior, Ventana de confirmación.

## // Archivos

| Archivo | Qué hace |
| --- | --- |
| `src/dominio/tareas.ts` | `estadoDe`, `esPorVencer`, `puedeMarcar`, `marcarPaso`, `puedeFinalizar`, `finalizar`, `tareaEnEjecucionDe`, `tareasVisiblesAlStaff`, `textoRestante` |
| `src/dominio/tareas.test.ts` | Pruebas de estados, por vencer, ejecución y contador |
| `src/pantallas/Staff.tsx` | Mis tareas, filtros, detalle, pasos, observaciones, finalizar, historial |
| `src/pantallas/comunes.tsx` | Avisos superiores (por vencer, sin conexión) |
| `src/App.tsx` | Escucha de conexión (`online` y `offline`) |

## // Verificación

1. `npm test`.
2. Playwright a 390 px como Ana: ver Mis tareas, abrir una tarea, comprobar que Finalizar está deshabilitado, marcar el primer paso, marcar los demás, escribir una observación, finalizar con confirmación, abrir Historial.
3. Como Luis: abrir una tarea vencida y comprobar que los pasos están deshabilitados.
4. Como Ana con la conexión cortada (`setOffline` y evento `offline`): comprobar el aviso y que no se pueden marcar pasos.

## // Resultados

Corrido el 2 de diciembre de 2026. `npm test` 36 de 36, `npm run build` sin errores. La hora de las capturas es la del contenedor donde se corrió.

| Criterio | Cómo se comprobó | Resultado |
| --- | --- | --- |
| H-10.a | Captura de Mis tareas con estado (icono y texto), título, lugar y hora; los filtros se ven, pero el tercero queda cortado al borde derecho a 390 px y no probé si se desplaza. Tampoco probé el filtrado | Cumple lo visible, filtrado sin verificar |
| H-10.b | Detalle con contador («Faltan 40 min»). Teléfono de compañeros y observaciones no se verificaron | Parcial |
| H-11.a | Playwright: marcar el primer paso cambia a «En ejecución» | Cumple |
| H-11.b | Solo prueba unitaria (`puedeMarcar`, «Termina primero…») | Cumple en dominio |
| H-11.c | Playwright: «Finalizar tarea» deshabilitado con «Faltan 2 pasos para poder finalizar.»; se habilita con los 3 pasos | Cumple |
| H-11.d | Playwright: Finalizar pide confirmación y, al aceptar, la tarea queda completada | Cumple |
| H-11.e | Solo prueba unitaria (una completada no admite marcar) | Cumple en dominio |
| H-11.f | Se escribió la observación, pero no se comprobó que el administrador la vea | Sin verificar de punta a punta |
| H-12.a | Solo prueba unitaria («otro responsable no puede marcar») | Cumple en dominio |
| H-12.b | Playwright: Luis abre una vencida, ve «Venció» y los pasos están deshabilitados | Cumple |
| H-12.c | Playwright: la tarea que Ana completó aparece en su Historial | Cumple |
| H-15.a | Playwright: el aviso «vence en menos de 1 hora» aparece arriba | Cumple |
| H-15.b | Pruebas unitarias del límite (59 sí, 60 no) | Cumple en dominio |
| H-16.a | Playwright: sin conexión sale «Sin conexión a internet. No puedes marcar pasos, guardar ni finalizar…» | Cumple |
| H-16.b | Playwright: sin conexión la casilla de un paso está deshabilitada | Cumple |

Diferencias con el wireframe: la app usa el título en Big Shoulders, colores del tema y una barra inferior flotante; el wireframe es plano y gris. La estructura (aviso, tarjeta de estado, pasos, observaciones, botón, barra) coincide. El Historial no tiene wireframe.

## // Pendientes

- Pedidos del cliente del 2 de diciembre: pestaña de atrasadas para quien empezó a tiempo (C-06, choca con S-03 y S-19), reabrir una completada (C-07, choca con S-16 y R14), bordes en tarjetas (C-01). Quedó abierto qué pasa con una tarea que se deja a medias.
- Verificar en pantalla H-10.b completo, H-11.b, H-11.f y H-12.a.
- Con `localStorage`, dos estudiantes en celulares distintos no comparten datos, así que R16 no se puede mostrar entre dispositivos (D-01).

## // Revisión adversarial

Hecha el 2 de diciembre de 2026 por Claude siguiendo `.claude/agents/revisor-adversarial.md`, leyendo `tareas.ts` y `Staff.tsx` contra esta spec. No se corrió como subagente aparte.

- **Importante · R16 y R11 entre dispositivos.** `puedeMarcar` decide con los datos que ese navegador tiene. Dos estudiantes con la misma tarea compartida, en celulares distintos, nunca se ven: los dos pueden marcar. Entre pestañas del mismo navegador se sincroniza con el evento `storage`, pero sin ser atómico: si dos marcan casi a la vez, gana la última escritura. Hay que resolverlo con la base de datos.
- **Importante · alcance.** S-03 y S-19 (la tarea que vence en ejecución pasa a vencida y libera al estudiante) contradicen lo que pidió el cliente: que pueda terminar si empezó a tiempo. Hoy `estadoDe` devuelve `vencida` apenas pasa la hora, aunque haya pasos marcados.
- **Menor.** `marcarPaso` alterna el paso. Un estudiante puede desmarcar su único paso: `ejecutaPor` vuelve a `null` y la tarea regresa a pendiente, con lo que se libera de R11 sin terminarla. El PRD no lo prohíbe ni lo permite. Es una pregunta para el cliente.
- **Menor.** Con el filtro «Por vencer» de la barra de filtros no se probó qué pasa si no hay ninguna: no se vio el estado vacío.
- **Menor.** H-11.f no se verificó en el lado del administrador.
- Se intentó marcar pasos en una vencida y sin conexión: ambos quedan deshabilitados con el motivo a la vista.

Revisión humana: pendiente de Justin.
