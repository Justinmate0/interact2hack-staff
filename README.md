## // Staff Interact2Hack · prototipo

Prototipo para celular (mobile first) de la herramienta del staff. Usa datos de ejemplo guardados en el navegador; no hay servidor ni inicio de sesión real todavía.

## // Cómo correrlo

```
npm install
npm run dev
npm test
```

Para verlo en el celular (misma red wifi que la compu): `npm run dev -- --host` y abre en el celular la dirección «Network» que muestra la terminal.

Abre la dirección que muestra la terminal y, en el navegador, activa la vista de celular (F12, icono de teléfono).

## // Qué incluye

- Staff: ver mis tareas, abrir una, marcar pasos, finalizar con confirmación, historial, tema claro/oscuro.
- Administrador: tablero con indicadores y grupos en el orden del PRD, crear tarea con lugar, pasos, responsables y aviso de choque de hora.
- Reglas implementadas en `src/dominio/tareas.ts` con pruebas: R8, R9, R10, R11, R12, R14, R16, R19, R21, R22, R24, R25, R29.

## // Qué no incluye

- Inicio de sesión real, correos, gestión de usuarios, disponibilidad, editar o borrar tareas, tareas completadas con evidencia.
- Diseño de escritorio: solo se centra con el ancho del celular.
- Puntos abiertos con el cliente (S-02, S-03, S-16, S-19, S-24): el prototipo no los decide; se llevan al cliente el 2 de diciembre.

## // Fuentes

Sora y Big Shoulders Display están en `public/fuentes/` (licencia OFL), sin Google Fonts.
