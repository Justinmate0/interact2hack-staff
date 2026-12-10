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
| Interfaz | Marca «Prioridad alta» (`marca-prioridad-alta`, borde y texto `--color-vencida`, icono de dos flechas hacia arriba) y «Prioridad baja» solo en el detalle. Selector de prioridad con `segmentos` (Alta, Normal, Baja; por defecto Normal) en el formulario. Buscador `Buscador` en `componentes/` con `type="search"`, etiqueta visible solo para lectores, botón «Borrar búsqueda» de 44 px. En el tablero, una tarjeta más «Prioridad alta» entre las de estado si hay alguna. «Mi día» en `Staff.tsx` con secciones `grupo-tiempo`; con un filtro elegido la lista va plana. «Cómo llegar» como fila de tres enlaces-botón (`ComoLlegar` en `Basicos.tsx`) en la ficha del lugar y en el detalle de la tarea del admin y del staff, solo si el lugar está ubicado. |
| Diseño | DESIGN v1.13 §7.26 y D-67 a D-70. |

## // Pruebas

- `src/dominio/organizar.test.ts`: búsqueda sin tildes ni mayúsculas, por lugar y por responsable; grupos por tiempo con sus bordes (59 min, fin del día, vencidas); enlaces con coordenadas.
- `src/datos/mapeo.test.ts`: la prioridad llega y por defecto es «normal».
- `e2e/prioridad-busqueda.spec.ts`: la marca sale en la tarea alta; buscar «sonido» deja una; buscar «zzz» dice que nada coincide; el staff ve los grupos por tiempo; la ficha de un lugar ubicado tiene los tres enlaces.

## // Resultados

Verificado el 10-dic-2026 en la nube (Chromium de Playwright).

| Prueba | Resultado |
| --- | --- |
| `npx tsc -b` | Sin errores. |
| `npm test` | 138 pasan (10 nuevas de `organizar` y `mapeo`). |
| `npm run build` | Compila. Paquete principal 542 kB (160 kB gzip), 1 kB más que antes. |
| `npm run e2e` | 30 pasan (4 nuevas en `e2e/prioridad-busqueda.spec.ts`; antes del código fallaban las 4). |
| Supabase real | Migración 020 aplicada: columna `prioridad` con las 6 tareas en «normal»; `guardar_tarea_v3` la ejecuta `authenticated` y no `anon` (consultado con `has_function_privilege`). |
| Capturas | `16-prioridad-busqueda-mi-dia/capturas/`: tablero a 390 px y 1280 px, «Mi día» a 390 px y 820 px, detalle, ficha, formulario, filtro y sin resultados. Nada encimado. |

No verificado: guardar una prioridad con una sesión real de administrador en el sitio publicado, abrir los enlaces de Google Maps, Apple Maps y Waze en un celular real.
