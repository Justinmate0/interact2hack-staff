# Spec 01 · Acceso y usuarios

Rama: `spec/01-acceso-y-usuarios` · Backlog: `docs/backlog/E1-acceso-y-usuarios.md` · Épica E1 (Must)

## // Historia

Como persona del staff o administrador quiero entrar con mi correo y mi contraseña, y como administrador quiero crear y administrar usuarios, para que solo entre quien yo autorizo y cada quien vea lo suyo.

## // Reglas del PRD que cubre

R1 (un solo perfil), R2 (sin registro, datos de un usuario, S-18), R3 (administrador master, S-17), R4 (contraseña inicial, entrega de credenciales, cambio y recuperación, S-01), R24 (qué ve cada perfil, S-23). Toca S-24 (qué pasa con las tareas al eliminar un usuario).

## // Criterios

H-01.a a H-01.c, H-02.a a H-02.e, H-03.a a H-03.c y H-04.a a H-04.b del backlog.

## // Pantallas

| Pantalla | Wireframe | Captura |
| --- | --- | --- |
| Iniciar sesión (hoja) | `wireframes/01-iniciar-sesion.svg` | `capturas/01-acceso.png`, `capturas/02-contrasena-equivocada.png` |
| Nuevo usuario (hoja) | `wireframes/02-nuevo-usuario.svg` | `capturas/04-nuevo-usuario.png` |
| Equipo | `wireframes/03-equipo.svg` | `capturas/03-equipo.png`, `capturas/05-mi-usuario-admin.png` |
| Perfil | `wireframes/04-perfil.svg` | `capturas/06-perfil.png` |

Comparaciones lado a lado en `comparaciones/`. Tokens y componentes: los de `DESIGN.md` (Hoja, Campo, Botón primario, Tarjeta de usuario, Barra inferior).

## // Archivos

| Archivo | Qué hace |
| --- | --- |
| `src/dominio/usuarios.ts` | `autenticar`, `validarUsuario`, `validarContrasena`, `cambiarContrasenaPropia`, `generarContrasena`, `puedeEliminarUsuario`, `quitarDeTareas` |
| `src/dominio/usuarios.test.ts` | Pruebas de acceso, usuarios y disponibilidad |
| `src/pantallas/Entrada.tsx` | Bienvenida, inicio de sesión y «¿Olvidaste tu contraseña?» |
| `src/pantallas/Equipo.tsx` | Lista de usuarios, crear, editar, cambiar contraseña, eliminar |
| `src/pantallas/Perfil.tsx` | Tema, disponibilidad propia, cambiar contraseña |
| `src/datos/semilla.ts`, `src/datos/almacen.ts` | Cuentas de ejemplo y almacenamiento en `localStorage` |

## // Verificación

1. `npm test`: reglas de `usuarios.ts`.
2. Recorrido con Playwright a 390 px sobre `npm run build` + `vite preview` (script de verificación del 2 de diciembre, no incluido en el repo): entrar con una contraseña mala, entrar con el correo en mayúsculas, abrir Equipo, Nuevo usuario, Perfil y el usuario propio del administrador.
3. Revisión de cada captura contra su wireframe.

## // Resultados

Corrido el 2 de diciembre de 2026. `npm test`: 36 de 36 pruebas pasan (18 de `usuarios.test.ts`). `npm run build`: compila sin errores de tipos.

| Criterio | Cómo se comprobó | Resultado |
| --- | --- | --- |
| H-01.a | Playwright: Ana con el correo en mayúsculas entra a Mis tareas; Carla entra al tablero. Prueba unitaria de `autenticar` | Cumple |
| H-01.b | Playwright: contraseña mala muestra «Correo o contraseña incorrectos.» con icono. Prueba unitaria, incluido usuario eliminado | Cumple |
| H-01.c | Playwright: la pantalla dice «No hay registro» y no ofrece registrarse | Cumple |
| H-02.a | Playwright: guardar con todo vacío no crea. Prueba unitaria de `validarUsuario` (nombre, correo, celular de 10 dígitos) | Cumple |
| H-02.b | Solo prueba unitaria | Cumple en dominio, no recorrido en pantalla |
| H-02.c | Playwright: el formulario trae «Generar» y «Enviar por correo» / «Se las doy yo». Prueba de que la contraseña generada cumple el mínimo | Cumple. El correo se simula, no se envía nada |
| H-02.d | Playwright: «Eliminar usuario» deshabilitado con «No puedes eliminarte a ti mismo.». Prueba unitaria para el master | Cumple |
| H-02.e | Solo prueba unitaria (`quitarDeTareas`) | Cumple en dominio, no recorrido en pantalla |
| H-03.a, H-03.b | Solo prueba unitaria (`cambiarContrasenaPropia`). La captura muestra que Perfil ofrece el cambio | Cumple en dominio, no recorrido en pantalla |
| H-03.c | No verificado en pantalla | Sin verificar |
| H-04.a | Capturas: Ana ve 3 tareas y Luis ve las suyas, mientras el tablero cuenta 7 en total | Cumple por observación |
| H-04.b | Captura del tablero con las 7 tareas | Cumple por observación |

Diferencias con los wireframes: la app usa la tipografía y los colores de `DESIGN.md` (el wireframe es gris), el título de pantalla va en Big Shoulders, y la hoja de inicio de sesión deja ver las tarjetas de ejemplo detrás. La estructura y el orden de los campos coinciden.

## // Pendientes

- Las contraseñas se guardan en texto plano en `localStorage` y las cuentas de ejemplo están a la vista en el login. Es un prototipo; ver `docs/deuda-tecnica.md` (D-01, D-02).
- Sin base de datos ni RLS: «cada perfil ve lo suyo» (R24) lo cumple solo la interfaz (D-01).
- El correo de credenciales y el de recuperar contraseña se simulan (D-03).
- Pedido del cliente el 2 de diciembre: no borrar usuarios, desactivarlos con un campo `activo` (C-08 en `docs/cliente/demo-2-dic.md`). Choca con H-02.e. Va primero al PRD.
- Duda abierta: foto y cambio de nombre en el perfil (C-10).

## // Revisión adversarial

Hecha el 2 de diciembre de 2026 por Claude siguiendo la lista de `.claude/agents/revisor-adversarial.md`, leyendo el código contra esta spec. No se corrió como subagente aparte.

- **Importante · seguridad.** `src/datos/semilla.ts` guarda contraseñas en texto plano y `autenticar` las compara en el navegador. Cualquiera con las herramientas del navegador puede leerlas, o poner `perfil: 'admin'` en `localStorage` y entrar al tablero. R24 y R2 dependen solo de la interfaz. Se reproduce abriendo `localStorage` → `i2h-prototipo-datos-v2`. Es la razón de D-01.
- **Importante · alcance.** H-02.e (eliminar usuario) choca con lo que pidió el cliente (desactivar). Si se construye tal como está la spec, se rehace.
- **Menor.** H-02.b, H-02.e y H-03.a/b solo tienen prueba unitaria; ningún recorrido en pantalla lo confirma.
- **Menor.** Intenté romper el correo con mayúsculas y espacios: `autenticar` normaliza (`trim` y minúsculas), así que no falla. La contraseña sí distingue mayúsculas, como debe.
- No se encontraron en el código `service_role` ni claves. `.env.local` está ignorado.

Revisión humana: pendiente de Justin.
