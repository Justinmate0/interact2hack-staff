---
name: siguiente-spec
description: Toma la siguiente spec pendiente de docs/specs/, la implementa con su rama y su PR, pasando por revisión adversarial antes de pedir la revisión humana.
---

# /siguiente-spec

1. Lee `AGENTS.md`. Si la tarea es visual, lee `DESIGN.md` completo antes de escribir código.
2. Busca en `docs/specs/` la primera spec cuya sección «Resultados» esté vacía o diga «Pendiente». Si no hay ninguna, avisa y termina.
3. Comprueba que existan su historia en `docs/backlog/` y, si tiene «Pantallas», sus wireframes en `docs/specs/NN-slug/wireframes/`. Si falta algo, detente y avisa.
4. Crea la rama `spec/NN-slug` desde `main`.
5. Escribe primero las pruebas de las reglas R que cubre (en `src/dominio/*.test.ts`) y mira que fallen.
6. Implementa lo mínimo para que pasen. Un commit por paso, con el id de la spec.
7. Corre `npm test` y `npm run build`. Anota en la spec, sección «Resultados», lo que pasó de verdad.
8. Saca capturas a 390 px y compáralas con los wireframes. Anota las diferencias.
9. Invoca al agente `revisor-adversarial` sobre el diff. Pega sus hallazgos en la sección «Revisión adversarial» de la spec y corrige lo importante.
10. Abre el pull request con la plantilla y deja la revisión humana para el integrante del equipo. No hagas merge.
