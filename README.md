## // Staff Interact2Hack · prototipo

Prototipo de la herramienta del staff, pensado primero para celular y con versión de escritorio. Los datos son de ejemplo y se guardan en el navegador: no hay servidor todavía.

## // Dirección publicada

https://interact2hack-staff.vercel.app (Vercel, despliega `main`). Si pide iniciar sesión en Vercel, es porque la protección del proyecto sigue activa (ver `docs/deuda-tecnica.md`, D-13). La demostración también corre local, con los comandos de abajo.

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

## // Cómo se construyó y dónde está cada cosa

| Qué | Dónde |
| --- | --- |
| Reglas para el agente y el equipo | `AGENTS.md` (y `CLAUDE.md`, que solo dice `@AGENTS.md`) |
| Sistema de diseño | `DESIGN.md` y `docs/diseno/brand-board.html` |
| Skill, agente revisor y hooks | `.claude/` (skill `/siguiente-spec`, agente `revisor-adversarial`, hooks de formato y de revisión) |
| PRD | `docs/prd/PRD.md` |
| Historias con DADO / CUANDO / ENTONCES | `docs/backlog/` |
| Specs, wireframes, capturas y comparaciones | `docs/specs/` |
| Lo que dijo el cliente | `docs/cliente/` (la demo del 2 de diciembre en `demo-2-dic.md`) |
| Atajos y su prioridad | `docs/deuda-tecnica.md` |
| Base de datos con RLS | `supabase/schema.sql` y `supabase/pruebas/` |

## // Qué se hizo con IA y qué se verificó

La IA (Claude) escribió el prototipo, el PRD, el DESIGN.md, las specs, los wireframes, el esquema de base de datos y este README, a partir de lo que dijo el cliente y de las instrucciones de Justin Peñafiel. Lo comprobado de verdad el 2 de diciembre de 2026: `npm test` (36 pruebas), `npm run build`, un recorrido con Playwright a 390 px por cada spec con sus capturas, y las pruebas de RLS en un PostgreSQL local. Lo que no se comprobó está en el apartado «Resultados» de cada spec y en `docs/deuda-tecnica.md`. La revisión humana de cada pull request es de Justin.

## // Seguridad

- El frontend todavía no usa Supabase. Cuando lo use, solo irán la URL y la clave pública; la `service_role` nunca.
- `.env.local` está en `.gitignore`.
- Las reglas de quién ve y modifica qué están escritas como RLS en `supabase/schema.sql` y probadas con `supabase/pruebas/rls.sql` (ver `supabase/pruebas/LEEME.md`). Probadas en un PostgreSQL local, no en Supabase real.

## // Fuentes

Sora y Big Shoulders Display están en `public/fuentes/` (licencia OFL), sin Google Fonts.
