# Cambios

## 1.2.0 — 2026-11-29

- Cada selección se persiste localmente y se envía automáticamente al terminar esa misma interacción, sin esperar otra acción ni confirmar.
- Las peticiones en curso pueden continuar al salir; los cambios nuevos intentan enviarse también al ocultar o cerrar la página.
- El historial privado conserva una copia exacta de las últimas elecciones aunque no haya resumen ni confirmación.
- El panel privado muestra «Últimas elecciones guardadas» separadas de los planes confirmados y reconstruye también los historiales anteriores.

## 1.1.0 — 2026-11-29

- Conectados el historial y los conteos a un repositorio privado de GitHub mediante Cloudflare Workers, sin D1.
- Guardados por separado los planes confirmados y el PNG original de la invitación.
- Token de acceso limitado al repositorio privado, configurado como secreto del Worker.
- Verificados guardado real, reintentos sin duplicados y coincidencia exacta del PNG; pruebas separadas de datos reales.

## 1.0.0 — 2026-11-29

- Primera versión de la invitación romántica con Lati y sus expresiones, vuelos y gestos.
- Selección múltiple de antojos, variedades y ambiente; fecha, hora y nota opcional.
- Revisión y confirmación del plan con carta que se dobla, se sella y recoge Lati.
- Invitación descargable en PNG con todos los detalles y sin botones.
- Historial y planes confirmados separados, con receptor privado y archivo de imágenes en GitHub preparados para conectar al final.
- Ajustes de uso en celular, tarjetas desplegables y acompañamiento de la mascota.
