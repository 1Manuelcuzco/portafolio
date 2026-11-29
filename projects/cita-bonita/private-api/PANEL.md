# Panel privado de Lati

Dirección: `https://lati-cita-privada.private-api.workers.dev/panel`.

Interfaz sencilla: selector de respuestas reales/pruebas, visitas, planes confirmados, invitación desplegable con descarga, conteos de agregar/quitar y recorrido cronológico. Actualización manual para evitar consultar GitHub constantemente. Se cargan hasta 20 visitas por página y 20 planes por visita.

## Protección

El servidor exige una identidad de Cloudflare Access validada por la plataforma mediante `ctx.access.getIdentity()`. Su correo debe coincidir exactamente con `OWNER_EMAIL` (sin distinguir mayúsculas). No confía en cabeceras de correo ni en JWT enviados por el cliente. La protección se aplica al HTML, a todos los JSON y a cada PNG; no hay una ruta pública alternativa de lectura. Los recursos privados llevan `Cache-Control: private, no-store` y no habilitan CORS. La página usa una política CSP con nonce y construye el contenido de las respuestas como texto.

El token de GitHub permanece en el secreto existente del Worker. La invitación pública sigue enviando a `/events` y `/invitations` sin iniciar sesión.

## Activación pendiente de Cloudflare Access

El panel está desplegado y bloqueado (403) hasta activar Cloudflare Access. La API de la cuenta respondió `access.api.error.not_enabled`. El propietario debe habilitar Zero Trust/Access desde su panel de Cloudflare y aceptar personalmente cualquier alta o condición que aparezca.

Después, crear una aplicación de Access de tipo **Self-hosted**, nombre **Panel de Lati**, para:

- Dominio: `lati-cita-privada.private-api.workers.dev`
- Ruta: `/panel` (incluye sus subrutas).
- Regla Allow: selector **Emails**, valor únicamente `manuel812e@gmail.com`.
- Inicio de sesión con código de un solo uso por correo, o un proveedor que verifique ese mismo correo.
- Sesión: 24 horas.

No proteger el dominio entero del receptor sin excepciones: eso interrumpiría el envío público de respuestas. La aplicación de este documento protege solo `/panel` y sus subrutas. `access-application.example.json` deja preparada esa configuración para la API.

## Verificación

22 pruebas unitarias pasaron, incluidas denegación sin sesión, correo ajeno, cabeceras falsificadas, protección de PNG y ausencia de caché pública. Se comprobó la interfaz localmente en escritorio y pantalla pequeña con datos sintéticos. En producción, `/panel`, `/panel/api/sessions` y `/panel/image/…` devuelven 403 sin Access, y el receptor público sigue respondiendo 200. Falta probar la entrada real del propietario después de habilitar Access.
