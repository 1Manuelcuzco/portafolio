# ¿Salimos? — versión 1.2.0

Una invitación interactiva para organizar una cita en Cajamarca, acompañada por Lati, un lorito crema y durazno. Incluye antojos y variedades, ambiente, fecha, hora, nota, confirmación animada y una invitación descargable en PNG.

## Página

`dist/` contiene la página estática completa. Copiar su contenido a la carpeta elegida del portafolio (por ejemplo, `cita/`) permite publicarla como subproyecto de GitHub Pages. Las rutas de los recursos son relativas. No requiere compilación.

## Datos privados — conexión activa

**Conexión activa:** función de Cloudflare y repositorio privado de GitHub, sin base de datos. Configuración y mantenimiento en [`private-api/GITHUB_SETUP.md`](private-api/GITHUB_SETUP.md).

`dist/tracking-config.js` utiliza el receptor HTTPS del Worker. El historial, los planes y las imágenes se guardan en `1Manuelcuzco/cita-datos-privados`. El frontend solo puede enviar datos; la lectura exige entrar a la cuenta de GitHub con acceso al repositorio privado.

El token no está en la página ni en Git: está configurado como secreto del Worker. La cola del navegador conserva las respuestas y el PNG si falla el envío y reintenta mientras la página está abierta o en una visita posterior. No se garantiza envío después de cerrar la pestaña o borrar sus datos. Para pruebas, abrir la página con `?pipo-test=1`.

Las selecciones se guardan y envían automáticamente al hacerlas, sin esperar al resumen, al siguiente botón ni a la confirmación. Día y hora se capturan al introducirlos; el texto se registra automáticamente después de una breve pausa, al salir del campo o al ocultar/cerrar la página. El panel muestra las últimas elecciones guardadas aunque la persona nunca confirme. El plan aceptado y su PNG siguen siendo registros separados.

Publicar únicamente la página estática en Pages. No subir exportaciones, respuestas, secretos ni imágenes de invitaciones al repositorio público. Los directorios y archivos privados están excluidos mediante `.gitignore`.

## Verificación

Con Node.js 24:

```sh
node --test tests/*.test.cjs tests/*.test.mjs
```

La mascota anterior está conservada en `versions/momo-conejo/`.
