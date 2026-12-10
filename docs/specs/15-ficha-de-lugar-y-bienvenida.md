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

Pendiente.
