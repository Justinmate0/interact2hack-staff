# Spec 18 · Reportar un problema

Rama: `spec/18-comentarios-y-reporte` · Backlog: `docs/backlog/E21-reportar-un-problema.md` · Épica E21

## // Historia

El informe de la investigación del 10-dic dice que las apps de staff necesitan una forma barata de decir «algo está mal» sin llamar. El chat está fuera de alcance (PRD §5), así que esta spec agrega un aviso de una sola vía, del staff al administrador, con «Visto». Los comentarios con hilo y la foto de evidencia (R28, Could) quedan para una spec posterior: la foto necesita un bucket nuevo con sus políticas y se prueba aparte.

## // Reglas

Agrega R32 y el supuesto S-35 (decidido por el equipo el 11-dic, anotado en `docs/cliente/demo-2-dic.md`). No cambia el estado de ninguna tarea ni reglas existentes. Reportar necesita conexión: no entra en la cola sin conexión (spec 17).

## // Decisiones técnicas

| Tema | Decisión |
| --- | --- |
| Base de datos | Migración `021_reportes.sql`: tabla `reportes` (`tarea_id`, `autor_id`, `texto` de 1 a 300, `creado_en`, `visto_por`, `visto_en`) con RLS: un administrador activo ve todo; el staff solo los suyos (`autor_id = auth.uid()`). Sin permisos de escritura directa. `reportar_problema(p_tarea, p_texto)` (`security definer`, `search_path = public, pg_temp`): solo staff que ve la tarea (`staff_ve_tarea`), tarea abierta, texto limpio de 1 a 300, máximo 5 sin ver por tarea y persona. `marcar_reporte_visto(p_reporte)`: solo administrador. Se agrega a la publicación Realtime. |
| Reglas | `src/dominio/reportes.ts` con pruebas: `validarReporte(texto)`, `largoReporte(texto)` (cuenta como `char_length`), `LARGO_REPORTE`, `MAX_SIN_VER`, `puedeReportarMas`, `reportesDe(reportes, tareaId)`, `sinVer(reportes, tareaId?)`. `atencionAdmin` suma el tipo `problema` (va primero, antes de `vencida`). |
| Datos | `Datos.reportes: Reporte[]`; `cargarTodo` los lee; `reportarProblema` y `marcarReporteVisto` en `servicio.ts`. |
| Interfaz | Marca `problema` («Con problema», icono de atención) en `TarjetaAdmin` y en el detalle del admin; sección «Problemas reportados» con «Marcar como visto». En el detalle del staff, botón «Reportar un problema» (`Hoja` con campo y contador) y la lista de sus avisos. |
| Diseño | DESIGN v1.15 §7.28 y D-74 a D-76. |

## // Pruebas

- `src/dominio/reportes.test.ts`: validación (vacío, solo espacios, 300 y 301 caracteres, espacios de más), `sinVer`, `reportesDe`, y `atencionAdmin` con un aviso sin ver.
- `src/datos/mapeo.test.ts`: la fila de un reporte llega al dominio.
- `supabase/pruebas/spec-18.sql`: staff reporta en su tarea; en una ajena, completada o con texto vacío o largo no; el sexto aviso se rechaza; un staff no ve los de otro; el administrador ve todos y marca visto; staff no marca visto; anon no ejecuta nada.
- `e2e/reportar-problema.spec.ts`: el staff abre «Reportar un problema», envía y se manda `reportar_problema` con el texto; sin conexión el envío está desactivado; el administrador ve «Con problema» y el aviso en «Necesita tu atención» y lo marca visto.

## // Resultados

- `npx tsc -b` sin errores. Vitest: 168 pruebas pasan. Playwright: 44 pruebas pasan (4 nuevas en `e2e/reportar-problema.spec.ts`).
- Migración 021 aplicada en el Supabase real y `supabase/pruebas/spec-18.sql` corrida allí: todas las líneas dieron OK (incluye el límite de 5, RLS de lectura, que el staff no marque visto y que anon no pueda nada).
- Capturas a 390 px en `docs/specs/18-reportar-un-problema/capturas/` (detalle del staff, la hoja, tablero del administrador y su detalle), hechas con sesión y datos simulados.

No verificado: el envío real de un aviso desde la app en producción con dos sesiones (staff y administrador a la vez) ni cómo se ve en un celular real. Quedan para una spec posterior los comentarios con hilo y la foto de evidencia (R28).
