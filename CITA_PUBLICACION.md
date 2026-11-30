# Invitación con Lati — v1.2.0

El proyecto completo vive en `projects/cita-bonita/`. Antes de compilar, `scripts/copy-cita.js` sincroniza exclusivamente `projects/cita-bonita/dist/` con `public/para-ti/cita/`. React publica esa carpeta en `build/para-ti/cita/`. Para cambios de la invitación, editar la fuente en `projects/cita-bonita/dist/` y ejecutar `node scripts/copy-cita.js`.

Dirección de publicación: https://1manuelcuzco.github.io/portafolio/para-ti/cita/

El workflow existente publica al hacer push a `main`. No se añade la invitación al catálogo Para ti ni se envían notificaciones.

El historial, los planes y las imágenes se guardan mediante un Worker de Cloudflare en el repositorio privado `1Manuelcuzco/cita-datos-privados`. El frontend contiene únicamente la URL de recepción; el token está en el almacén de secretos del Worker. Configuración y mantenimiento en `projects/cita-bonita/private-api/GITHUB_SETUP.md`. No se utiliza una base de datos adicional.

Los archivos del receptor son código de preparación, no datos personales. La compilación no los publica en Pages. No añadir respuestas, exportaciones, secretos ni PNG de invitaciones al repositorio público.

Para verificar la invitación con Node.js 24, desde `projects/cita-bonita/`:

```sh
node --test tests/*.test.cjs tests/*.test.mjs
```
