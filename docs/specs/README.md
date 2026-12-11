# Specs

## // Cómo se leen

Una spec por funcionalidad, con la historia y las reglas del PRD que cubre, sus criterios (los mismos ids del backlog), las pantallas, la tabla de archivos, cómo se verificó, los resultados y los pendientes. Cada spec con pantallas trae sus wireframes en `NN-slug/wireframes/`, las capturas de verificación en `NN-slug/capturas/` y la comparación lado a lado en `NN-slug/comparaciones/`.

| Spec | Historias | Épicas |
| --- | --- | --- |
| `01-acceso-y-usuarios.md` | H-01 a H-04 | E1 |
| `02-crear-y-asignar-tarea.md` | H-05 a H-09 | E2, E3 |
| `03-ejecutar-tarea-en-el-celular.md` | H-10 a H-12, H-15, H-16 | E4, E6 |
| `04-tablero-de-cumplimiento.md` | H-13, H-14 | E5 |
| `05-conectar-supabase.md` | H-17 a H-19 | E8 |
| `06-ajustes-de-formulario.md` | H-20 a H-23 | E9 |
| `07-atrasadas-y-reabrir.md` | H-24, H-25 | E10 |
| `08-usuarios-disponibilidad-y-perfil.md` | H-26 a H-28 | E11 |
| `09-mapa-3d-del-campus.md` | H-29 a H-31 | E12 |
| `10-inicio-animado-y-navegacion.md` | H-32 a H-35 | E13 |
| `11-claridad-y-guia.md` | H-36 a H-40 | E14 |
| `12-mapa-claro-y-tablet.md` | H-41 a H-43 | E15 |
| `13-pulido-y-rendimiento.md` | H-44 a H-47 | E16 |
| `14-rediseno-y-recorrido.md` | H-48 a H-51 | E17 |
| `15-ficha-de-lugar-y-bienvenida.md` | H-52, H-53 | E18 |
| `16-prioridad-busqueda-mi-dia.md` | H-54 a H-57 | E19 |
| `17-sin-conexion.md` | H-58, H-59 | E20 |
| `18-reportar-un-problema.md` | H-60, H-61 | E21 |

## // Nota sobre el orden

El prototipo se construyó el 30 de noviembre y el 1 de diciembre, antes de que existieran estas specs y los wireframes. Las specs se escribieron el 2 de diciembre sobre lo ya construido, así que no siguen el orden PRD → backlog → spec → tests → código. Los wireframes se dibujaron a partir de `DESIGN.md` y de las pantallas ya hechas, y son de menor detalle que la app. Está anotado en `docs/deuda-tecnica.md`. Desde la presentación final, cada spec nueva se escribe antes del código.
