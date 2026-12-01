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

- Arranque con el logo y bienvenida con tarjetas de ejemplo que entran una tras otra. «Entrar como staff» abre una hoja para elegir el usuario de ejemplo.
- Barra inferior flotante tipo píldora: el destino activo se marca con una píldora lima que se desliza y lleva contador (tareas por hacer del staff, vencidas en el tablero).
- Staff: Mis tareas con filtros tocables (Todas, Por vencer, En ejecución, Pendientes, Vencidas), detalle que entra desde la derecha y se cierra deslizando desde el borde izquierdo, pasos con animación al marcar, botón de finalizar fijo al alcance del pulgar, confirmación en una hoja que sube desde abajo, aviso superior «Tarea finalizada» y la tarjeta que se despide de la lista. Historial y Perfil con selector de tema.
- Administrador: tablero con cifras que cuentan al entrar, indicadores tocables que llevan a su grupo, grupos plegables, botón «Crear» redondo que abre «Nueva tarea» en una hoja arrastrable, aviso de choque de hora, aviso superior «Tarea creada» y la tarjeta nueva resaltada. Pantalla Equipo con lo que tiene a cargo cada estudiante.
- Encabezado que muestra el nombre de la pantalla en la franja negra al bajar.
- Todo con tema claro y oscuro, y con «reducir movimiento» del sistema nada se desliza ni gira (DESIGN.md §5.5).
- Reglas implementadas en `src/dominio/tareas.ts` con pruebas: R8, R9, R10, R11, R12, R14, R16, R19, R21, R22, R24, R25, R29.

## // Qué no incluye

- Inicio de sesión real, correos, crear o editar usuarios (Equipo solo muestra), disponibilidad, editar o borrar tareas, tareas completadas con evidencia.
- Diseño de escritorio: solo se centra con el ancho del celular.
- Puntos abiertos con el cliente (S-02, S-03, S-16, S-19, S-24): el prototipo no los decide; se llevan al cliente el 2 de diciembre.

## // Fuentes

Sora y Big Shoulders Display están en `public/fuentes/` (licencia OFL), sin Google Fonts.
