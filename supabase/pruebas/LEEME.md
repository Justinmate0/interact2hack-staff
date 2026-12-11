# Pruebas de RLS

## // Qué prueban

`rls-supabase.sql` corre en el Supabase real con las cuentas de ejemplo y simula a cada persona (Ana, Luis, Pablo, Carla, el master). Comprueba quién ve y modifica qué, y que las reglas R11, R12, R13, R14 y R24 las hace cumplir la base de datos. Cada línea del resultado lleva el id de la regla.

`rls-real.mjs` hace lo mismo desde Node con la clave pública, igual que lo haría alguien desde el navegador (incluye Auth y PostgREST).

## // Cómo correrlas

Con `rls-supabase.sql`: pegarlo en el editor SQL de Supabase y ejecutarlo. Termina con un error a propósito, `RESULTADOS: ...`, y ese error deshace todo lo que probó. Las líneas que dicen `FALLO` son problemas.

Con `rls-real.mjs`, desde la raíz del repositorio, con `.env.local` lleno y las variables `PASS_STAFF`, `PASS_ADMIN` y `PASS_MASTER` con las contraseñas de ejemplo (en Git Bash: `export PASS_STAFF=...`):

```
node --env-file=.env.local supabase/pruebas/rls-real.mjs
```

Al final debe decir `TODAS LAS PRUEBAS PASARON`. Solo suelta los candados que toma; no reinicia los datos.

## // Qué se comprobó de verdad

- El 10 de diciembre de 2026 se corrió `rls-supabase.sql` en el Supabase real: todas las líneas dieron el resultado esperado.
- `rls-real.mjs` **no se pudo correr** ese día: el contenedor donde trabajó la IA no tiene permiso de red hacia `*.supabase.co`. Hay que correrlo en la computadora de Justin.

## // Pruebas por spec

`spec-06.sql` a `spec-09.sql` y `spec-16.sql` se corren igual que `rls-supabase.sql`: se pegan en el editor SQL, terminan con `RESULTADOS: ...` y deshacen todo. `spec-16.sql` (prioridad, H-54.d) se corrió el 10-dic-2026 en el Supabase real: todas las líneas dieron OK.

`spec-18.sql` (reportar un problema, H-60 y H-61, con la migración 022) se corrió el 11-dic-2026 en el Supabase real: todas las líneas dieron OK (la persona reporta en su tarea; no en una ajena, completada, vacío ni de más de 300; el sexto aviso sin ver se rechaza; la tabla no se escribe directo; solo un administrador marca visto; anon no puede nada).
