# Registro privado de Pipo — conexión pendiente

**La opción elegida ahora es guardar historial, planes y PNG en GitHub privado sin D1.** Usar [`GITHUB_SETUP.md`](GITHUB_SETUP.md) y `wrangler.github.jsonc`. El resto de este documento describe la alternativa anterior con D1.

La web de `dist/` sigue siendo estática y compatible con GitHub Pages, incluso en una subcarpeta. El receptor de este directorio se despliega **aparte**, en Cloudflare Workers con D1. No se ha creado ninguna base de datos ni conectado ningún endpoint.

## Qué queda preparado

- Historial de agregar/quitar grupos y variedades, incluyendo retiradas de variedades al desmarcar su grupo.
- Agregar/quitar «Sorpréndeme» sin contar los antojos conservados como eliminados.
- Cambios confirmados de texto libre, día, hora y nota. No se registra cada tecla.
- Copia de las selecciones al llegar al resumen, sin considerarla una aceptación.
- Plan confirmado únicamente al pulsar «Confirmar nuestra cita», con ID propio, fecha de confirmación, respuestas y texto de la invitación. Se guarda separado del historial; repetir la misma confirmación no duplica el plan.
- Sesión por pestaña (se conserva al recargar), IDs únicos y orden secuencial.
- Pruebas en localhost marcadas `test`; publicación marcada `live`, configurable.
- Cola local persistente, confirmación explícita del receptor, reintentos e inserciones idempotentes. Solo se elimina de la cola lo confirmado.
- Exportación JSON privada con historial paginado, conteos y último resumen por sesión; las pruebas se consultan por separado.

**Sin endpoint, los datos solo quedan en el navegador de quien responde. No llegan al organizador y no se pueden recuperar desde otro dispositivo.** Se enviarán cuando ese mismo navegador vuelva a abrir la página con la conexión configurada. Borrar los datos del navegador o usar modo privado puede perder la cola. No se promete entrega tras cerrar la pestaña; se reintenta en la próxima visita.

## Conectar al final

1. Crear un Worker y una base D1 en la cuenta del propietario. Copiar `wrangler.example.jsonc` a `wrangler.jsonc` y sustituir `database_id` y `ALLOWED_ORIGINS` por el origen exacto del portafolio (por ejemplo `https://usuario.github.io`, sin la ruta del subproyecto). Añadir el dominio propio si aplica. La configuración real está ignorada por Git.
2. Aplicar `schema.sql` a D1: `npx wrangler d1 execute pipo-private-events --remote --file schema.sql` desde este directorio.
3. Crear un secreto aleatorio de al menos 32 caracteres y guardarlo con `npx wrangler secret put ADMIN_TOKEN`. Nunca escribirlo en el repositorio, el frontend o una URL.
4. Desplegar el receptor: `npx wrangler deploy`. Confirmar que `/admin/export` sin autorización devuelve 401 y que el dominio ajeno no puede escribir desde navegador. El frontend solo tiene permiso de escritura; no existe una ruta pública de lectura.
5. En `dist/tracking-config.js`, configurar `endpoint` con la URL HTTPS terminada en `/events`. Mantener `mode: 'auto'` y abrir el enlace con `?pipo-test=1` para tus pruebas, también después de publicar. Envía el enlace sin ese parámetro a la invitada. Los eventos ya guardados conservan su modo original.
6. Publicar `dist/` como subproyecto del portafolio, sin publicar exportaciones ni archivos privados. Los scripts usan rutas relativas. Los archivos del receptor pueden estar en Git: contienen código, no respuestas ni secretos. Publica **solo** `dist/` como sitio.
7. Verificar que un agregar/quitar aparece una sola vez incluso después de reintentar, y descargar el JSON desde `/admin/export` enviando el token en la cabecera `Authorization: Bearer …` mediante un cliente HTTP privado. No poner esa cabecera en la página pública. Guardar las descargas dentro de `private-data/` (ignorado por Git) o fuera del repositorio.

Consulta de pruebas: `/admin/export?mode=test`. Filtrar una sesión: `?session=ID`. Si `nextCursor` no es null, pedir la siguiente página con `?cursor=VALOR` manteniendo los mismos filtros. Los conteos y selecciones finales abarcan todo el filtro, no solo esa página.

También está listo `node private-api/export.mjs https://TU-RECEPTOR.workers.dev` (añadir `--test` para pruebas). Requiere el secreto en la variable de entorno `PIPO_ADMIN_TOKEN`, recorre todas las páginas y guarda el JSON en `private-data/`, que Git ignora. No incrustar el token en el comando, archivos públicos ni enlaces.

Para descargar **solo los planes confirmados en otro archivo JSON**, ejecutar `node private-api/export.mjs https://TU-RECEPTOR.workers.dev --plans`. Usa la ruta protegida `/admin/plans` y guarda un archivo `pipo-planes-…json`; el historial usa `pipo-historial-…json`. Admite también `--test` y paginación. Cada confirmación modificada se conserva como un plan nuevo, con su sesión y hora para distinguirla de las anteriores.

Sin conexión, la confirmación se conserva en una entrada local separada `pipo.plan.v1.ID` y en la cola de envío. La animación de la carta es visual: la pantalla indica que se guardó en este dispositivo. Descargar la invitación genera un PNG local con todos los detalles y sin botones; no envía datos a un servicio de imágenes.

## Interpretación

Los conteos muestran acciones, no un ranking fiable de gustos. Una categoría agregada una vez y dos variedades agregadas son tres acciones diferentes. Comprimir/expandir y los gestos de Pipo no generan selecciones. Las selecciones finales llevan `surprise: true` cuando corresponde: los antojos anteriores pueden conservarse como borrador, pero no forman parte de la elección activa.

El enlace público permite enviar eventos. CORS limita navegadores ajenos, **no autentica a una persona ni impide solicitudes fabricadas por scripts**. No se almacenan IP, ubicación precisa, identidad ni huella del dispositivo. Antes de conectar, configurar límites de solicitudes en el proveedor si se necesita proteger la cuota. Solo el propietario con el secreto puede leer/exportar. El aviso breve de la página informa de que las elecciones se guardan para organizar la cita.

## Pruebas locales

`node --test tests/tracking.test.cjs tests/receiver.test.mjs tests/invitation.test.cjs` desde la raíz. No requieren conexión ni credenciales. Las del receptor usan el SQLite integrado de Node 24 para verificar SQL, deduplicación, autorización y exportación.

Documentación: https://developers.cloudflare.com/d1/worker-api/d1-database/ y https://developers.cloudflare.com/workers/configuration/secrets/

## Copia privada de la invitación en GitHub — pendiente de conexión

El navegador genera una sola imagen PNG al confirmar, la conserva en IndexedDB y usa esos mismos bytes tanto para descargarla como para enviarla al receptor. No depende de que la invitada pulse «Descargar». Si falla la conexión, reintenta cada 30 segundos, al recuperar conexión y en la siguiente visita. No elimina la copia local sin respuesta explícita; borrar los datos del navegador puede perderla. No se promete envío con la página cerrada.

Al conectar al final:

1. Crear un repositorio **privado separado** del portafolio, por ejemplo invitaciones-privadas, sin colaboradores adicionales ni publicación Pages. Una carpeta dentro de un repositorio público no es privada.
2. Configurar en el Worker GITHUB_ARCHIVE_REPO con propietario/repositorio. Crear un token de acceso específico para ese único repositorio con Contents: Read and write; guardarlo mediante npx wrangler secret put GITHUB_ARCHIVE_TOKEN. Nunca ponerlo en dist/, Git, URLs ni archivos exportados.
3. Mantener endpoint vacío hasta el despliegue del receptor. Al configurar /events, el cliente usa /invitations en el mismo receptor. Solo acepta PNG de hasta 2 MiB asociados a un plan confirmado existente, y comprueba que el repositorio sea privado antes de cada escritura.
4. Las imágenes aparecen en invitations/live/ID-DEL-PLAN.png; las pruebas en invitations/test/. El ID corresponde al del archivo JSON de planes. Los reintentos idénticos no crean nuevos commits; un PNG distinto no sobrescribe el original. Fallos o conflictos retienen la imagen para reintento.

El endpoint de imágenes solo permite escritura desde los orígenes configurados, no lectura pública. Igual que /events, CORS no identifica a una persona: configurar límites de solicitudes al conectar. El token solo vive como secreto del Worker. El servidor no sigue enlaces proporcionados por la invitada ni permite elegir repositorio o ruta.

Documentación oficial: https://docs.github.com/en/rest/repos/contents y https://docs.github.com/en/rest/repos/repos

Pruebas completas: node --test tests/*.test.cjs tests/*.test.mjs
