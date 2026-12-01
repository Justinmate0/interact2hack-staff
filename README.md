## // Staff Interact2Hack · prototipo

Prototipo de la herramienta del staff, pensado primero para celular y con versión de escritorio. Los datos son de ejemplo y se guardan en el navegador: no hay servidor todavía.

## // Cómo correrlo

```
npm install
npm run dev
npm test
```

Para verlo en el celular (misma red wifi que la compu): `npm run dev -- --host` y abre en el celular la dirección «Network» que muestra la terminal.

## // Cuentas de ejemplo

| Cuenta | Correo | Contraseña |
| --- | --- | --- |
| Administrador master | master@usfq.edu.ec | master123 |
| Carla Ruiz (admin) | carla.ruiz@usfq.edu.ec | admin123 |
| Ana Torres (staff) | ana.torres@estud.usfq.edu.ec | staff123 |
| Luis Vega (staff) | luis.vega@estud.usfq.edu.ec | staff123 |
| Mía Salazar (staff, solo tardes) | mia.salazar@estud.usfq.edu.ec | staff123 |
| Pablo Mena (staff, viernes a domingo) | pablo.mena@estud.usfq.edu.ec | staff123 |

En la pantalla de inicio de sesión hay botones que llenan estas cuentas. «Reiniciar datos de ejemplo» (en Perfil) vuelve todo al inicio.

## // Qué incluye

- Inicio de sesión con correo y contraseña, sin registro (las cuentas las crea un administrador), «Mostrar contraseña» y «¿Olvidaste tu contraseña?».
- Staff: Mis tareas con filtros, detalle que entra desde la derecha, pasos, observaciones, finalizar con confirmación, Historial y Perfil (tema, su disponibilidad y cambiar su contraseña).
- Administrador:
  - Tablero con indicadores y grupos plegables. Cada tarjeta abre el detalle con pasos, observaciones del staff, editar y eliminar, respetando los bloqueos (en ejecución, completada).
  - Crear y editar tareas: solo aparece el staff disponible a la hora en que vence (R5), aviso de choque de hora (R29) y «Cambiar fecha o reasignar» para las vencidas.
  - R13: mientras un administrador edita, los demás ven «En edición por [nombre]» y no pueden editar. Se prueba con dos pestañas del mismo navegador, cada una con un administrador distinto.
  - Equipo: crear usuarios (perfil, datos, contraseña inicial con «Generar», cómo se entregan las credenciales y disponibilidad por día), editarlos, cambiarles la contraseña y eliminarlos. El master y uno mismo no se pueden eliminar.
  - Mapa de zonas (idea nuestra, por confirmar con el cliente): cada lugar con sus tareas, estados y quién las tiene. No es ubicación en tiempo real. Desde ahí se agregan lugares (R8).
- Escritorio (1024 px o más): la barra se vuelve menú lateral, las tarjetas van en rejilla, el detalle del staff sale como panel a la derecha y las hojas como ventana centrada.
- Marcas «Por confirmar con el cliente · S-xx» donde la app aplica un supuesto abierto del PRD.
- Tema claro y oscuro, y con «reducir movimiento» del sistema nada se desliza ni gira.
- Reglas en `src/dominio/` con 36 pruebas.

## // Qué no incluye

- Servidor y base de datos: los datos viven en el navegador de cada dispositivo (dos pestañas del mismo navegador sí se sincronizan).
- Envío real de correos (credenciales y recuperar contraseña muestran un mensaje).
- Evidencia al completar una tarea (R28).
- Puntos abiertos con el cliente (S-02, S-03, S-16, S-19, S-24): el prototipo no los decide; se llevan al cliente el 2 de diciembre.

## // Fuentes

Sora y Big Shoulders Display están en `public/fuentes/` (licencia OFL), sin Google Fonts.
