# Spec 15 · Ficha del lugar con referencia y bienvenida más llena

Rama: `spec/15-ficha-de-lugar` · Backlog: `docs/backlog/E18-ficha-de-lugar-y-bienvenida.md` · Épica E18

## // Historia

Justin pidió el 10-dic que al tocar un lugar del mapa salga un cuadro con su dirección o referencia («en el H100, al lado de la pagoda»), además del mapa 3D, y que la bienvenida no tenga tanto espacio vacío.

## // Decisiones técnicas

| Tema | Decisión |
| --- | --- |
| Base de datos | Migración `019_referencia_lugar.sql`: columna `lugares.referencia text` (máximo 120, `check`), función `describir_lugar(p_lugar, p_referencia)` `security definer` con `search_path = public, pg_temp`, solo administradores (`es_admin()`). La tabla ya tiene RLS (spec 05); el staff la lee igual que hoy. |
| Reglas | `validarReferencia(texto)` en `src/dominio/mapa.ts`, con pruebas: recorta espacios, vacía = quitar, más de 120 = error. |
| Datos | `Datos.referencias: Record<string, string>` por nombre de lugar; `servicio.describirLugar`. |
| Ficha | La hoja del lugar de `Mapa.tsx` empieza con un bloque «ficha-lugar»: icono de mapa, referencia o «Todavía no tiene referencia», estado de ubicación y, para el administrador, «Agregar/Editar referencia» que abre un campo en la misma hoja. |
| Detalle | `DetalleStaff` y `DetalleAdmin` muestran la referencia debajo del lugar. |
| Bienvenida | Tres beneficios con icono debajo de la pila; el contenedor usa `min-height: 100dvh` con `justify-content: space-between` en celular; centrado con ancho máximo en pantallas grandes. |
| No se inventan | No se cargan referencias de ejemplo: no conocemos los nombres reales de cada lugar. Las escribe el administrador. |

## // Pruebas

- `src/dominio/mapa.test.ts`: `validarReferencia`.
- `e2e/ficha-lugar.spec.ts`: al tocar «Casa Blanca» la ficha muestra su referencia; el admin la edita y se manda `describir_lugar`; sin referencia dice «Todavía no tiene referencia»; la bienvenida a 390 × 844 no deja un hueco de más de un tercio.

## // Resultados

Verificado el 10-dic-2026 en la nube (Chromium de Playwright).

| Prueba | Resultado |
| --- | --- |
| `npm test` | 128 pasan (3 nuevas de `validarReferencia`). |
| `npm run build` | Compila sin errores. |
| `npm run e2e` | 26 pasan (4 nuevas en `e2e/ficha-lugar.spec.ts`; antes del código fallaban). |
| Supabase real | Migración 019 aplicada: columna `referencia` creada; `describir_lugar` la puede ejecutar `authenticated` y no `anon` (consultado con `has_function_privilege`). |
| Bienvenida | Capturas a 390×844, 375×667, 430×932 y 1024×768. En pantallas de menos de 720 px de alto se ocultan los beneficios para que el botón quede visible. |

No verificado: guardar una referencia de verdad con una sesión de administrador en el sitio publicado, ni en un celular real.
