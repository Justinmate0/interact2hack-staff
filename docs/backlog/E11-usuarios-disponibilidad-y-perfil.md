# E11 · Desactivar usuarios, disponibles por día y perfil propio

Spec: `docs/specs/08-usuarios-disponibilidad-y-perfil.md` · Prioridad: Must · Reglas: R2, R3, R5, R23, R31 · Origen: N-19, N-20, N-21, S-18, S-24, S-29

## // H-26 · Desactivar y reactivar usuarios (C-08, N-19)

Como administrador, quiero desactivar a un usuario en lugar de borrarlo, para que sus tareas queden guardadas y pueda volver si hace falta.

- **H-26.a** DADO la ficha de un usuario, ENTONCES el botón dice «Desactivar usuario» (no «Eliminar») y pide confirmación explicando qué pasa con sus tareas (S-24).
- **H-26.b** DADO que lo desactivo, ENTONCES ya no puede entrar, sale de sus tareas pendientes y sus completadas se conservan con su nombre.
- **H-26.c** DADO la pantalla Equipo, ENTONCES los desactivados salen en una sección plegada «Desactivados», con su nombre y la marca «Desactivado».
- **H-26.d** DADO un desactivado, CUANDO toco «Reactivar», ENTONCES vuelve a estar activo y puede entrar con su contraseña de antes; no vuelve solo a las tareas de las que salió.
- **H-26.e** DADO el master o mi propia cuenta, ENTONCES no se puede desactivar (R3, S-17), ni en la pantalla ni en el servidor.

## // H-27 · Ver quién está disponible un día (C-05, C-09, N-20)

Como administrador, quiero elegir un día y ver quiénes del staff están, para organizar el evento y saber con quién cuento hoy.

- **H-27.a** DADO la pantalla Equipo, ENTONCES arriba hay un selector de días (hoy y los 6 siguientes, con «Hoy» marcado) y la lista «Disponibles ese día».
- **H-27.b** DADO un día elegido, ENTONCES salen solo los estudiantes activos con disponibilidad ese día de la semana, ordenados por la hora en que empiezan, con su rango («08:00 a 14:00»). Quien no tiene horario definido sale como «Todo el día» (R5).
- **H-27.c** DADO que nadie está disponible ese día, ENTONCES se lee «Nadie del staff está disponible ese día».
- **H-27.d** DADO el tablero, ENTONCES una tarjeta «Hoy en el evento» dice cuántos del staff están disponibles hoy y sus nombres (o «Nadie del staff está disponible hoy»), y al tocarla lleva a Equipo con «Hoy» elegido.
- **H-27.e** La lista por día cambia al día siguiente sin recargar, porque usa la hora de la pantalla.

## // H-28 · Cambiar mi nombre y mi foto (C-10, N-21)

Como usuario, quiero cambiar mi nombre y poner una foto en mi perfil, para que el equipo me reconozca.

- **H-28.a** DADO mi perfil, ENTONCES puedo tocar «Cambiar nombre», escribir uno nuevo (no vacío, máximo 80 caracteres) y guardarlo; se ve en todas las pantallas de todos al instante.
- **H-28.b** DADO mi perfil, CUANDO toco «Poner foto» y elijo una imagen, ENTONCES se recorta cuadrada, se reduce a 256 px y se sube; mi avatar muestra la foto en lugar de las iniciales.
- **H-28.c** DADO una imagen que no es foto o pesa más de 8 MB, ENTONCES se rechaza con el motivo escrito.
- **H-28.d** DADO que tengo foto, ENTONCES puedo «Quitar foto» y vuelven las iniciales.
- **H-28.e** DADO la base de datos, ENTONCES nadie puede cambiar el nombre o la foto de otro por su cuenta: solo la persona misma (o un administrador el nombre, R2), y las fotos solo las ven usuarios con sesión.
- **H-28.f** El correo y el teléfono siguen sin poder cambiarse desde el perfil (S-18).
