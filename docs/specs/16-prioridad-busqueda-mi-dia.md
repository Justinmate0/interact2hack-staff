# Spec 16 · Prioridad, búsqueda, «Mi día» y cómo llegar

Rama: `spec/16-prioridad-busqueda-mi-dia` · Backlog: `docs/backlog/E19-prioridad-busqueda-mi-dia.md` · Épica E19

## // Historia

Después de la investigación del 10-dic (94 páginas, `investigacion-ux/informe-ux-apps-de-tareas.md`), Justin pidió construir las mejoras. Esta spec toma las cuatro de más impacto y menor esfuerzo: prioridad con filtro (Asana, ClickUp, Todoist la tienen; el informe recomienda filtrar, no complicar), búsqueda local (Baymard: se espera), «Mi día» agrupado por tiempo (patrón de Asana «Hoy / Próximo» y Planner «My Day») y enlaces «Cómo llegar» (URLs universales de Google Maps, Apple Maps y Waze).

## // Reglas

No cambia R1 a R31. R22 (orden por urgencia) se mantiene: la prioridad se muestra y se filtra, no reordena.

## // Decisiones técnicas

| Tema | Decisión |
| --- | --- |
| Base de datos | Migración `020_prioridad.sql`: `tareas.prioridad text not null default 'normal' check (prioridad in ('alta','normal','baja'))`. Función `guardar_tarea_v3(…, p_prioridad)` `security definer` con `search_path = public, pg_temp`: llama a `guardar_tarea_v2` (que valida admin, candado y todo lo demás) y en la misma transacción pone la prioridad. `guardar_tarea_v2` sigue disponible para no romper pestañas abiertas con la versión anterior. |
| Reglas | `src/dominio/organizar.ts` con pruebas: `normalizar`, `buscarTareas(tareas, texto, nombreDe)`, `agruparPorTiempo(tareas, ahora)` y `enlacesComoLlegar(punto)`. |
| Interfaz | Marca «Prioridad alta» (`marca-prioridad`, color `--color-vencida` de borde, icono `atencion`). Buscador `Buscador` en `componentes/` con `type="search"`, etiqueta visible solo para lectores, botón «Borrar búsqueda» de 44 px. En el tablero, una tarjeta más «Prioridad alta» entre las de estado si hay alguna. «Mi día» en `Staff.tsx` con secciones `grupo`. «Cómo llegar» como fila de tres enlaces-botón. |
| Diseño | DESIGN v1.13 §7.26 y D-67 a D-70. |

## // Pruebas

- `src/dominio/organizar.test.ts`: búsqueda sin tildes ni mayúsculas, por lugar y por responsable; grupos por tiempo con sus bordes (59 min, fin del día, vencidas); enlaces con coordenadas.
- `src/datos/mapeo.test.ts`: la prioridad llega y por defecto es «normal».
- `e2e/prioridad-busqueda.spec.ts`: la marca sale en la tarea alta; buscar «sonido» deja una; buscar «zzz» dice que nada coincide; el staff ve los grupos por tiempo; la ficha de un lugar ubicado tiene los tres enlaces.

## // Resultados

Pendiente.
