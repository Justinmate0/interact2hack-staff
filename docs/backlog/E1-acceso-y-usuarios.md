# E1 · Acceso y usuarios

Spec: `docs/specs/01-acceso-y-usuarios.md` · Prioridad: Must · Reglas: R1 a R4, R24

## // H-01 · Entrar con mi correo y contraseña

Como persona del staff o administrador, quiero entrar con mi correo institucional y mi contraseña, para ver solo lo que me corresponde.

- **H-01.a** DADO que tengo una cuenta activa, CUANDO escribo mi correo (sin importar mayúsculas) y mi contraseña correctos, ENTONCES entro a mi pantalla: tablero si soy administrador, Mis tareas si soy staff.
- **H-01.b** DADO que escribo una contraseña equivocada o mi cuenta fue eliminada, CUANDO presiono entrar, ENTONCES veo un mensaje de error y no entro.
- **H-01.c** DADO que estoy en la pantalla de acceso, ENTONCES no hay opción de registrarme (R2).

## // H-02 · Administrar usuarios

Como administrador, quiero crear, editar y eliminar usuarios, para que solo entre quien yo autorizo.

- **H-02.a** DADO que creo un usuario, CUANDO dejo vacío el nombre, el correo (o no es válido) o el celular (no tiene 10 dígitos), ENTONCES la pantalla marca el campo y no guarda (R2).
- **H-02.b** DADO que ya existe un correo, CUANDO creo otro usuario con el mismo correo, ENTONCES no me deja. Al editar a la misma persona sí.
- **H-02.c** DADO que creo un usuario, CUANDO elijo «Generar» contraseña, ENTONCES sale una de 8 o más caracteres, y elijo si se entrega por correo o en persona (R4, S-01).
- **H-02.d** DADO que soy administrador, CUANDO intento eliminar al administrador master o a mí mismo, ENTONCES no me deja (R3, S-17).
- **H-02.e** DADO que elimino a un usuario, ENTONCES sus tareas completadas se conservan; en las pendientes pierde su lugar y, si era el único, la tarea pasa a no asignada (R23, S-24).

## // H-03 · Cambiar mi contraseña

Como usuario, quiero cambiar mi contraseña desde mi perfil, para mantenerla privada.

- **H-03.a** DADO que estoy en Perfil, CUANDO escribo mi contraseña actual y una nueva de 8 o más caracteres repetida igual, ENTONCES se cambia.
- **H-03.b** DADO que la actual está mal, o la nueva es corta o no coincide, ENTONCES veo el motivo y no se cambia.
- **H-03.c** DADO que olvidé mi contraseña, CUANDO uso «¿Olvidaste tu contraseña?», ENTONCES la app muestra un mensaje de que se enviaría un correo (simulado en el prototipo).

## // H-04 · Cada perfil ve lo suyo

- **H-04.a** DADO que soy staff, ENTONCES solo veo las tareas que me asignaron y las urgentes abiertas, incluidas mis vencidas (R24).
- **H-04.b** DADO que soy administrador, ENTONCES veo todas las tareas, también las de otros administradores (R24).
