# Spec 11 · Claridad: qué me toca, qué falta y qué significa cada cosa

Rama: `spec/11-claridad-y-guia` · Backlog: `docs/backlog/E14-claridad-y-guia.md` · Épica E14

## // Historia

Justin probó la app el 9 de diciembre y pidió que se entienda mucho más fácil: los avisos, qué le toca a cada quien, qué no y qué falta, con la misma estética. Esta spec agrega una capa de orientación encima de lo que ya existe, sin cambiar reglas.

## // Reglas del PRD que cubre

No cambia R1 a R31: usa R9 (estados), R11 (una en ejecución), R19 (por vencer), R20 (atrasadas), R22 (orden de urgencia) y R24 (qué ve el staff). Supuesto nuevo S-32: la guía de primera vez y la tarjeta «Ahora» son propuesta nuestra.

## // Investigación (10-dic-2026)

| Práctica actual | Cómo se aplica aquí |
| --- | --- |
| Superficies centradas en terminar tareas: la app propone la siguiente acción en vez de solo listar (tendencia 2026 de «task-completion surfaces»). | Tarjeta «Ahora» del staff y «Necesita tu atención» del administrador. |
| Avisos por niveles de atención (alto, medio, bajo), agrupados y resumidos para evitar la fatiga; lo alto solo para lo que pide acción (Smashing Magazine, 2025). | Un aviso resumido por tipo; sin conexión primero; el aviso resumido es tocable y filtra. |
| Divulgación progresiva y guías contextuales cortas que se pueden saltar y volver a ver (patrones de onboarding de Appcues y NN/g). | Guía de tres pasos por perfil, una vez por dispositivo, y «Ver la guía otra vez». |
| Estados vacíos que explican qué pasa y qué viene. | «Estás al día» y «Todo en orden» con explicación. |
| Accesibilidad por defecto (tendencia 2026). | Todo con icono y texto, 44 px, movimiento reducido y lector de pantalla. |

Fuentes: smashingmagazine.com/2025/07/design-guidelines-better-notifications-ux, dev.to «Five UI/UX patterns quietly defining 2026», appcues.com/blog/user-onboarding-guide.

## // Decisiones técnicas

| Tema | Decisión |
| --- | --- |
| Reglas | `src/dominio/guia.ts`, funciones puras con pruebas: `siguienteAccion(tareas, uid, ahora)`, `resumenPorVencer(tareas, ahora)` y `atencionAdmin(tareas, ahora)`. |
| Tarjeta «Ahora» | Componente `TarjetaAhora`: bloque negro (`--color-franja`) con anillo de avance lima, título, detalle y botón lima. Entra con la subida de siempre. |
| Avisos | `AvisosSuperiores` muestra uno por tipo: sin conexión y el resumen de por vencer, que en Mis tareas es un botón que filtra. |
| Atención del administrador | Componente `Atencion` arriba del panel de indicadores del tablero. |
| Guía | `GuiaPrimeraVez` en una Hoja con tres pantallas por perfil; se recuerda en `localStorage` (`i2h-guia-<perfil>`). |
| Leyenda | `LeyendaEstados` en una Hoja, con el texto según el perfil. |
| Detalle del staff | Marca «Sigue» en el primer paso sin marcar; botón «Faltan N pasos» o «Finalizar tarea»; motivo en un recuadro con icono. |

## // Verificación

1. `npm test`, `npm run build` y `npm run e2e`.
2. Capturas a 390 px: Mis tareas con «Ahora», detalle con «Sigue», tablero con «Necesita tu atención», guía y leyenda.
3. Revisión adversarial con el agente `revisor-adversarial`.

## // Resultados

Hecho el 10-dic-2026.

| Qué | Resultado |
| --- | --- |
| Pruebas | `npm test`: 121 pruebas, 27 nuevas en `src/dominio/guia.test.ts` (orden de la siguiente acción, resumen de avisos, orden de la atención del administrador, qué hacer si está bloqueada, cuándo se muestra el botón de finalizar y los casos borde de la revisión). `npm run build` sin errores de tipos. `npm run e2e`: 8 de 8 (las e2e cubren la entrada; esta spec no agrega e2e porque piden una sesión, y las e2e no tocan producción). |
| Capturas a 390 px | En `11-claridad-y-guia/`: `mis-tareas-ahora-390.png`, `detalle-sigue-390.png`, `detalle-motivo-390.png`, `leyenda-estados-390.png`, `guia-primera-vez-390.png`, `al-dia-390.png`, `tablero-atencion-390.png` y `tablero-atencion-oscuro-390.png`. Hechas en un arnés local con datos de ejemplo, sin entrar a producción. |
| Interacción (Playwright, arnés local que no se sube) | «Continuar» abre la tarea en ejecución; «Ver» del aviso deja activo el chip «Por vencer» y baja a la lista; «Ver las 6» despliega las 6 filas y tocar una abre el detalle; la guía se cierra con «Entendido» o Esc y queda guardada; desde Perfil se reabre. Con movimiento reducido la guía cambia de pantalla al instante. |
| Accesibilidad | A 390 px ningún botón visible mide menos de 44 px y no hay desplazamiento horizontal. Todos los estados nuevos llevan icono y texto. |
| Escritorio | A 1280 px la tarjeta «Necesita tu atención» y la tarjeta «Ahora» ocupan el ancho del contenido junto al menú lateral. |

| Revisión adversarial | 1 bloqueante: se escondía «Finalizar» en una atrasada propia completa cuando la persona tenía otra en ejecución (N-17, S-27); corregido con `mostrarFinalizar` y su prueba. 5 importantes corregidos: atrasada completa decía «te faltan 0 pasos»; urgentes ajenas impedían «Estás al día»; la guía decía «en orden» (R14 permite cualquier orden); atrasada en edición, urgente por vencer sin responsables y reasignada con pasos mal explicadas; faltaban pruebas. Menores corregidos: textos de la leyenda, aviso de una sola tarea también tocable, región `status` del aviso, «Ver» cierra el detalle con su animación, ids con `useId`, tokens nuevos en vez de literales en el CSS nuevo y la marca S-32. Queda como deuda D-28 (responsables desactivados). |

No verificado: el recorrido con una sesión real en el sitio de Vercel (lo hace Justin), y la guía en un celular físico.
