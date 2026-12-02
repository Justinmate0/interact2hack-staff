# Pruebas de RLS

## // Qué prueban

`rls.sql` carga `supabase/schema.sql` en un PostgreSQL local, simula `auth.uid()` y los roles de Supabase, y comprueba con cuentas distintas quién ve y modifica qué. Cada prueba lleva el id de la regla del PRD que cubre.

Esto **no** es Supabase real: no prueba Auth, ni PostgREST, ni las claves. Prueba las políticas y las funciones del esquema.

## // Cómo correrlas

Hace falta PostgreSQL 16. Desde la raíz del repositorio:

```
pg_ctl -D /tmp/pgprueba initdb
pg_ctl -D /tmp/pgprueba -o "-p 5544" start
psql -p 5544 -d postgres -c "create database prueba"
psql -p 5544 -d prueba -f supabase/pruebas/rls.sql
```

Al final debe decir `TODAS LAS PRUEBAS DE RLS PASARON`. Si una regla falla, el script se detiene con un error que empieza con `FALLO:` y dice cuál.

## // Qué se comprobó que las pruebas detectan

El 2 de diciembre se rompió el esquema a propósito de 10 maneras y se comprobó que las pruebas fallan en cada una (tareas visibles para todos, administrador que edita en ejecución, cualquiera que cambia perfiles, sin límite de una tarea en ejecución, dos personas que marcan la misma tarea, vencida que se puede marcar, finalizar con pasos sin marcar, urgente siempre abierta, teléfonos de todos, sin candado de edición). No se guardaron esos esquemas rotos en el repositorio.
