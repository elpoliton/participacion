# politon.pe/participacion — guía del repositorio

Web estática de **Alertas de participación ciudadana** de POLITON. Repositorio público `elpoliton/participacion`, rama `main`. Todo en español.

## Mapa del sitio
- `index.html` — página única: «Participa esta semana» (plazos en los próximos 7 días), «Agenda de eventos», alertas con filtro por categoría y recuadro «Cómo participar», y sección «Noticias». Lee `datos/alertas.json` con `fetch`.
- `assets/contenido.js` — categorías (nombre, ícono, color) y tipos. Si agregas una categoría, agrégala también en `tools/validar.py`.
- `datos/alertas.json` — lista de alertas. La edita la tarea diaria.
- `tools/validar.py` — valida el JSON. Correr: `python3 tools/validar.py`.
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

## Registro de cambios
- 2026-12-11: creación del repositorio con la web inicial (index.html, contenido.js, validar.py, workflow FTP) y las primeras 7 alertas.
