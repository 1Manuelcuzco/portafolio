# Panel privado de Lati

Dirección: `https://lati-cita-privada.private-api.workers.dev/panel`.

Interfaz sencilla: selector de respuestas reales/pruebas, visitas, planes confirmados, invitación desplegable con descarga, conteos de agregar/quitar y recorrido cronológico. Actualización manual para evitar consultar GitHub constantemente. Se cargan hasta 20 visitas por página y 20 planes por visita.

«Últimas elecciones guardadas» muestra el estado que dejó la persona, incluso si no avanzó a la siguiente pregunta ni confirmó. El historial conserva los cambios y una copia exacta por interacción. La confirmación y su PNG son registros separados; no hacen falta para conservar las selecciones. Pulsar Actualizar en el panel consulta las novedades guardadas.

## Protección

El servidor exige una identidad de Cloudflare Access validada por la plataforma mediante `ctx.access.getIdentity()`. Su correo debe coincidir exactamente con `OWNER_EMAIL` (sin distinguir mayúsculas). No confía en cabeceras de correo ni en JWT enviados por el cliente. La protección se aplica al HTML, a todos los JSON y a cada PNG; no hay una ruta pública alternativa de lectura. Los recursos privados llevan `Cache-Control: private, no-store` y no habilitan CORS. La página usa una política CSP con nonce y construye el contenido de las respuestas como texto.

El token de GitHub permanece en el secreto existente del Worker. La invitación pública sigue enviando a `/events` y `/invitations` sin iniciar sesión.

## Cloudflare Access activado

El propietario activó Zero Trust Free y creó la aplicación desde su cuenta. El panel y sus subrutas redirigen al inicio de sesión de `snowy-moon-7d06.cloudflareaccess.com`; las rutas públicas del receptor siguen funcionando. El servidor mantiene además la comprobación exacta de `OWNER_EMAIL`, independientemente de las reglas configuradas en Access.

La configuración prevista para la aplicación de tipo **Self-hosted**, nombre **Panel de Lati**, es:

- Dominio: `lati-cita-privada.private-api.workers.dev`
- Ruta: `/panel` (incluye sus subrutas).
- Regla Allow: selector **Emails**, valor únicamente `manuel812e@gmail.com`.
- Inicio de sesión con código de un solo uso por correo, o un proveedor que verifique ese mismo correo.
- Sesión: 24 horas.

No proteger el dominio entero del receptor sin excepciones: eso interrumpiría el envío público de respuestas. La aplicación de este documento protege solo `/panel` y sus subrutas. `access-application.example.json` deja preparada esa configuración para la API.

## Verificación

29 pruebas unitarias pasaron, incluidas denegación sin sesión, correo ajeno, cabeceras falsificadas, protección de PNG y ausencia de caché pública. Se comprobó la interfaz localmente en escritorio y pantalla pequeña con datos sintéticos. En producción, `/panel`, `/panel/api/sessions` y `/panel/image/…` redirigen al inicio de sesión sin mostrar contenido privado; `/events` responde 200 y su preflight 204 desde el portafolio. El primer inicio de sesión real debe completarlo personalmente el propietario.

## Archivar respuestas

El botón Archivar respuestas archiva todas las visitas del filtro elegido (reales o pruebas), tras confirmación. Ver archivadas permite consultarlas y Restaurar respuestas las devuelve a la lista activa. No se eliminan historiales, planes ni imágenes. Los índices privados archivo/live.json y archivo/test.json guardan los identificadores archivados y la fecha. Las nuevas visitas siguen apareciendo en la lista activa; los eventos tardíos de una visita archivada siguen guardándose sin reactivarla.

La operación exige identidad del propietario, POST JSON y Origin del mismo panel. Se verificaron archivado, restauración, separación de modos, conservación de archivos y conflictos de escritura con pruebas automatizadas; la interfaz se comprobó con datos sintéticos locales.
