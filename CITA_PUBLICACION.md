# Invitación con Lati — v1.0.0

El proyecto completo vive en `projects/cita-bonita/`. La compilación del portafolio copia exclusivamente `projects/cita-bonita/dist/` a `build/cita/`.

Dirección de publicación: https://1manuelcuzco.github.io/portafolio/cita/

El workflow existente publica al hacer push a `main`. No se añade la invitación al catálogo Para ti ni se envían notificaciones.

El historial, los planes y las imágenes privadas todavía no están conectados a ningún servidor. El endpoint del frontend permanece vacío. La configuración del receptor y del repositorio privado se completará al final, siguiendo `projects/cita-bonita/private-api/README.md`.

Los archivos del receptor son código de preparación, no datos personales. La compilación no los publica en Pages. No añadir respuestas, exportaciones, secretos ni PNG de invitaciones al repositorio público.

Para verificar la invitación con Node.js 24, desde `projects/cita-bonita/`:

```sh
node --test tests/*.test.cjs tests/*.test.mjs
```
