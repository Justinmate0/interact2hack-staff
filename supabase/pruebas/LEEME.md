# Pruebas de RLS

## // Qué prueban

`rls-supabase.sql` corre en el Supabase real con las cuentas de ejemplo y simula a cada persona (Ana, Luis, Pablo, Carla, el master). Comprueba quién ve y modifica qué, y que las reglas R11, R12, R13, R14 y R24 las hace cumplir la base de datos. Cada línea del resultado lleva el id de la regla.

`rls-real.mjs` hace lo mismo desde Node con la clave pública, igual que lo haría alguien desde el navegador (incluye Auth y PostgREST).

## // Cómo correrlas

Con `rls-supabase.sql`: pegarlo en el editor SQL de Supabase y ejecutarlo. Termina con un error a propósito, `RESULTADOS: ...`, y ese error deshace todo lo que probó. Las líneas que dicen `FALLO` son problemas.

Con `rls-real.mjs`, desde la raíz del repositorio y con `.env.local` lleno:

```
node --env-file=.env.local supabase/pruebas/rls-real.mjs
```

Al final debe decir `TODAS LAS PRUEBAS PASARON`. Deja los datos de ejemplo como estaban.

## // Qué se comprobó de verdad

- El 10 de diciembre de 2026 se corrió `rls-supabase.sql` en el Supabase real: todas las líneas dieron el resultado esperado.
- `rls-real.mjs` **no se pudo correr** ese día: el contenedor donde trabajó la IA no tiene permiso de red hacia `*.supabase.co`. Hay que correrlo en la computadora de Justin.
