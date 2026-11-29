# ¿Salimos? — versión 1.0.0

Una invitación interactiva para organizar una cita en Cajamarca, acompañada por Lati, un lorito crema y durazno. Incluye antojos y variedades, ambiente, fecha, hora, nota, confirmación animada y una invitación descargable en PNG.

## Página

`dist/` contiene la página estática completa. Copiar su contenido a la carpeta elegida del portafolio (por ejemplo, `cita/`) permite publicarla como subproyecto de GitHub Pages. Las rutas de los recursos son relativas. No requiere compilación.

## Datos privados — conexión pendiente

**Conexión elegida:** función de Cloudflare y repositorio privado de GitHub, sin base de datos. Preparación y pasos finales en [`private-api/GITHUB_SETUP.md`](private-api/GITHUB_SETUP.md).

La configuración pública de `dist/tracking-config.js` mantiene `endpoint` vacío: las selecciones y la imagen se conservan en el navegador; todavía no llegan al organizador ni a GitHub.

`private-api/` prepara el receptor separado para el historial y los planes confirmados. También permite archivar el mismo PNG descargable en un repositorio privado separado. La configuración, los secretos y la conexión se completarán al final; consultar `private-api/README.md`.

Publicar únicamente la página estática en Pages. No subir exportaciones, respuestas, secretos ni imágenes de invitaciones al repositorio público. Los directorios y archivos privados están excluidos mediante `.gitignore`.

## Verificación

Con Node.js 24:

```sh
node --test tests/*.test.cjs tests/*.test.mjs
```

La mascota anterior está conservada en `versions/momo-conejo/`.
