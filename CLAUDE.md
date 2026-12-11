# politon.pe/participacion — guía del repositorio

Web estática de **Alertas de participación ciudadana** de POLITON. Repositorio público `elpoliton/participacion`, rama `main`. Todo en español.

## Mapa del sitio
- `index.html` — página única: botón de modo día/noche, «Participa esta semana» (plazos en los próximos 7 días), «Agenda de eventos», alertas con filtro por categoría y recuadro «Cómo participar», «Noticias», «Boletín del día» (con archivo por fecha), formulario de suscripción por correo, «Cómo se actualiza esta web» y el asistente (chatbot sin IA).
- `assets/estilos.css` — estilos y colores; modo día/noche con `data-theme` en `<html>` (se recuerda en localStorage) y, si no se eligió, sigue al sistema.
- `assets/app.js` — carga los datos y pinta las secciones; envía la suscripción a `suscribir.php`.
- `assets/chatbot.js` — asistente por reglas: preguntas frecuentes (FAQ) con palabras clave y búsqueda por palabras en las alertas. Para agregar respuestas, añade objetos `{claves:[…], resp:"…", cat:"<categoría opcional>"}` a `FAQ` (claves en minúsculas y sin tildes).
- `assets/contenido.js` — categorías (nombre, ícono, color) y tipos. Si agregas una categoría, agrégala también en `tools/validar.py`.
- `datos/alertas.json` — lista de alertas. La edita la tarea diaria.
- `datos/boletines.json` — lista de boletines diarios `{fecha, titulo, contenido}`; `contenido` usa formato simple: `### título`, `#### subtítulo`, `**negrita**`, `[texto](https://…)` y listas con `- `. La tarea diaria agrega uno por día (una fecha = un boletín; si ya existe el de hoy, lo reemplaza).
- `datos/tareas.json` — texto de la sección «Cómo se actualiza esta web»; la tarea diaria pone `ultima_actualizacion` con la fecha del día.
- `suscribir.php` / `baja.php` — guardan los correos en `/home/<usuario>/datos_privados/suscriptores_participacion.csv` (fuera de la carpeta pública y fuera del repo) con columnas email, fecha, token_baja, estado. La baja es `baja.php?t=<token_baja>`. El envío de correos aún no está implementado.
- `tools/validar.py` — valida alertas, boletines y tareas. Correr: `python3 tools/validar.py`.
- `.github/workflows/publicar.yml` — en cada push a `main` valida y, si están los secretos FTP, publica por FTP en politon.pe/participacion.

## Publicación (FTP)
Secretos del repo (Settings → Secrets and variables → Actions): `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD` y, opcional, `FTP_DIR` (carpeta destino; por defecto `public_html/participacion/`). Sin ellos, el workflow solo valida y deja un aviso. No escribas claves ni correos en este archivo: el repo es público.

## Campos de cada alerta
Obligatorios: `id` (AAAA-MM-DD-slug), `publicado`, `agregado`, `tipo` (norma|convocatoria|eleccion|evento|noticia), `categoria`, `titulo`, `resumen`, `entidad`, `ambito` (nacional|regional|provincial|distrital|institucional), `lugar`, `lat`, `lng`, `fuente`, `enlace`, `acceso` (libre|pro), `destacado` (true/false).
Opcionales: `actualizado`, `como_participar` (obligatorio en la práctica para alertas nuevas), `dirigido_a`, `modalidad` (presencial|virtual|mixta|vacío), `hora` (HH:MM), `norma`, `departamento`, `fecha_clave`, `fecha_clave_texto`, `relacionados` (lista de {titulo, fuente, enlace, fecha}), `imagen`, `imagen_credito`, `etiquetas`.

## Categorías (id)
presupuesto, rendicion, concertacion, vecinal, consulta, prepublicacion, juventud, derechos, elecciones, normativa-electoral, judicial, colegios, universidades, sociedad-civil, redes.

## Reglas
- Un caso = un registro: las novedades van en `relacionados` y `actualizado`, no en alertas duplicadas.
- `destacado:true` solo con plazo en los próximos 7 días o muy relevante; pasar a false cuando la fecha_clave ya pasó.
- Imágenes vacías por defecto; nunca fotos de prensa ni de menores. Sin datos personales de particulares.
- Antes de cada commit: `git pull --rebase` (la tarea diaria publica cerca de las 7 a. m.).

## SEO, íconos y presentación
- `<head>` de `index.html`: título y descripción, canonical, Open Graph/Twitter (imagen `assets/img/og-participacion.png`, 1200×630), JSON-LD (Organization, WebSite, CollectionPage) y `<noscript>` con un resumen. Si cambias el enfoque del sitio, actualiza esos textos.
- Íconos: `favicon.svg` (campana sobre rojo #c53030), `favicon.ico`, `assets/img/apple-touch-icon.png`, `assets/img/icono-192.png`, `assets/img/icono-512.png` y `site.webmanifest`.
- `sitemap.xml`: agrega ahí cada página nueva.
- `presentacion/`: diapositivas (JPG + PDF) de la ponencia en la Semana de la Integridad 2026 (11/12/2026). Es contenido fijo; no lo toca la tarea diaria. **Versiones:** cada cambio es una versión nueva en su carpeta (`presentacion/vN/` con `diapositiva-N.jpg` y `Politon-Alertas-participacion-vN.pdf`) y `index.html` muestra la vigente; las anteriores no se borran (la v2 está en la raíz de `presentacion/`, con su página `v2.html`). El modo presentación (diapositivas, control desde el celular, QR en grande) vive en politon.pe/joseguzman/ponencias/ciencia-politica/innovacion-civica-integridad/ (repo `elpoliton/joseguzman`).

## Registro de cambios
- 2026-12-11 (noche): presentación v4 en `presentacion/v4/` (la última diapositiva solo menciona las propuestas de la AML y enlaza a politon.pe/participacion y al Huecómetro, `/huecometro/`); v3 conservada en `v3.html` + `v3/`. El Huecómetro no está en este repo: lo publica otro chat.
- 2026-12-11 (noche): presentación v3 (última diapositiva con las propuestas de participación ciudadana en la AML) en `presentacion/v3/`; la v2 se conserva (`v2.html`). Botón «▶ Presentar como diapositivas» hacia la ponencia en politon.pe/joseguzman.
- 2026-12-11 (noche): favicon nuevo y manifiesto, SEO (canonical, Open Graph, JSON-LD, sitemap) y página `presentacion/` con la ponencia de la Semana de la Integridad 2026.
- 2026-12-11 (tarde): modo día/noche, boletín del día con archivo, sección de tareas, suscripción por correo (PHP) y asistente sin IA. Secretos FTP configurados (cuenta FTP limitada a politon.pe/participacion, FTP_DIR=./).
- 2026-12-11: creación del repositorio con la web inicial (index.html, contenido.js, validar.py, workflow FTP) y las primeras 7 alertas.
