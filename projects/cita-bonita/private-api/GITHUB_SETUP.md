# Conexión elegida: GitHub privado, sin base de datos

Panel de consulta privado: ver [`PANEL.md`](PANEL.md). Su interfaz y protección están desplegadas y Cloudflare Access está activado. Entrada: `https://lati-cita-privada.private-api.workers.dev/panel`.

Repositorio de archivos: `1Manuelcuzco/cita-datos-privados` (privado).
Página: `https://1manuelcuzco.github.io/portafolio/para-ti/cita/`.
Receptor: `github-worker.mjs`; configuración: `wrangler.github.jsonc`.

## Archivos que podrás ver en GitHub

- `historial/live/SESION.json`: eventos ordenados, conteos de agregar/quitar, último resumen y IDs de planes confirmados.
- `planes/live/PLAN.json`: aceptación explícita y todas las respuestas finales.
- `invitations/live/PLAN.png`: exactamente la misma imagen que descarga la invitada.
- Las pruebas usan las carpetas `test/`, separadas de las respuestas reales.

El historial se actualiza durante el recorrido. Los reintentos se deduplican por ID y los conflictos de escritura se reintentan. La aceptación y el PNG se conservan sin sobrescribir versiones distintas. Un fallo no confirma el guardado y el navegador mantiene la cola para reintentar. No se garantiza envío después de cerrar la pestaña o borrar los datos del navegador.

## Pasos de conexión

1. Iniciar sesión en Cloudflare con Wrangler: `pnpm dlx wrangler@4 login` desde este directorio. La autorización se completa personalmente en el navegador.
2. Desplegar el receptor: `pnpm dlx wrangler@4 deploy --config wrangler.github.jsonc`.
3. En GitHub, crear personalmente un token de acceso específico (fine-grained): propietario `1Manuelcuzco`, **Only select repositories → cita-datos-privados**, permiso **Contents → Read and write**. Elegir caducidad. No habilitar acceso a todos los repositorios ni permisos de administración o workflows.
4. En Cloudflare, abrir el Worker `lati-cita-privada` → Settings → Variables and Secrets → Add → Secret. Nombre: `GITHUB_ARCHIVE_TOKEN`. Pegar el token allí y desplegar. No enviarlo por chat, ponerlo en un archivo o usarlo como argumento de terminal. Alternativamente, introducirlo de forma interactiva con `wrangler secret put GITHUB_ARCHIVE_TOKEN --config wrangler.github.jsonc`.
5. Comprobar el receptor con datos de prueba, verificar los tres tipos de archivos en el repositorio privado y, solo entonces, configurar el endpoint público `/events` en `dist/tracking-config.js` y publicar Pages.
6. Abrir la invitación con `?pipo-test=1` para nuevas pruebas. Para el enlace real, quitar ese parámetro.

Estado actual: **conectado y verificado**. Receptor: `https://lati-cita-privada.private-api.workers.dev/events`. Se comprobó un historial de prueba con 2 agregados y 1 retirada, reenvío sin duplicados, plan separado y PNG idéntico al original. No hay contraseña de GitHub ni token en la página. El token está en el binding `GITHUB_ARCHIVE_TOKEN` de tipo `secret_text`; revocarlo o dejarlo caducar en GitHub detiene la escritura.

El receptor no ofrece lectura de respuestas: se consultan entrando al repositorio privado con tu propia cuenta. El origen de escritura permitido es el del portafolio. CORS no identifica personas ni impide clientes programáticos; para uso público amplio, configurar límites y protección de abuso en Cloudflare. El servicio no registra IP ni ubicación en los JSON.

La implementación D1 anterior (`worker.mjs`, `schema.sql`, `export.mjs`) se conserva como alternativa, pero **no se despliega ni necesita configurarse** en este modo. `github-worker.mjs` reutiliza únicamente su validación de eventos.

## Verificación local

Desde la raíz de la invitación:

```sh
node --test tests/*.test.cjs tests/*.test.mjs
```

Desde este directorio, sin credenciales:

```sh
pnpm dlx wrangler@4 deploy --config wrangler.github.jsonc --dry-run
```
