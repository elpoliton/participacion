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
- `suscribir.php` / `baja.php` — guardan los correos en `/home/<usuario>/datos_privados/suscriptores_participacion.csv` (fuera de la carpeta pública y fuera del repo) con columnas email, fecha, token_baja, estado, nombre, distrito, region, provincia (las filas antiguas pueden no tener las últimas). Región, provincia y distrito se eligen en listas encadenadas y se validan contra `assets/ubigeo.json`. La baja es `baja.php?t=<token_baja>` (también acepta POST para la baja con un clic).
- `assets/ubigeo.json` — regiones (25), provincias (196) y distritos (1893) del Perú, `{región:{provincia:[distritos]}}`, armado con el ubigeo del INEI (repo jmcastagnetto/ubigeo-peru-aumentado) y los nombres con tildes de joseluisq/ubigeos-peru. Si se crea un distrito nuevo, agrégalo aquí.
- `enviar.php` — envía por correo el boletín del día (de `datos/boletines.json`) a los suscriptores activos, con saludo por nombre y enlace de baja. Solo corre desde la línea de comandos: lo dispara una tarea cron del cPanel cada mañana después de la publicación. Remitente `alertas@politon.pe` (buzón del cPanel). Registro de envíos en `datos_privados/envios_participacion.json` (no reenvía a quien ya lo recibió ese día) y bitácora en `datos_privados/envios_participacion.log`. Prueba: `php enviar.php --prueba=correo@ejemplo.com`.
- **Portada dinámica (v2, 19/12/2026):** encabezado con fondo animado, cifras que cuentan solas (alertas activas, plazos en 7 días, temas, lugares), cinta de próximas fechas bajo el encabezado, aparición de tarjetas al hacer scroll, cuenta regresiva «Faltan N días» y botón **«Ver más»** en cada alerta (el resumen se corta a 3 líneas; «Cómo participar», «Dirigido a» y «También informan» quedan dentro de `.mas`). Los enlaces `#a-<id>` abren la tarjeta. Todo respeta `prefers-reduced-motion`.
- `presupuesto-participativo/index.html` — página «Presupuesto participativo: que Lima decida»: qué es (PBP, Porto Alegre), ciclo de 5 pasos vs. fases de la Ley 28056, tabla comparativa, **mapa de Lima Metropolitana** (Leaflet local en `assets/vendor/leaflet/`, teselas de CARTO) con filtros por tipo y estado, diagnóstico, propuestas para implementar, hoja de ruta 2027 y cómo participar. Enlazada desde la portada (sección «Presupuesto participativo en Lima»), el menú, el pie, el asistente y el sitemap.
- `datos/pp-lima.json` — datos del mapa: `{actualizado, ciclo, nota, procesos:[{nombre, tipo (metropolitano|distrital), lat, lng, estado (documentado|sin_datos), hito, fuente, enlace, fecha, monto?, participantes?}]}`. 44 procesos (MML + 43 distritos). Para sumar un distrito verificado: cambia su `estado` a `documentado` y llena `hito`, `fuente` y `enlace` (fuente oficial). No lo toca la tarea diaria.
- `tools/validar.py` — valida alertas, boletines, tareas y `pp-lima.json`. Correr: `python3 tools/validar.py`.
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
- `huecometro/index.html`: **Huecómetro**, observatorio ciudadano de la vía pública (página única, sin dependencias salvo las tipografías de Google). Reportes de baches, semáforos malogrados, veredas, alumbrado, buzones y fugas; apoyos («me afecta») por reporte; mapa de calor en canvas con coordenadas reales de Lima y Callao (esquemático, sin cartografía base); informe y ficha por distrito con el alcalde responsable; guía para reclamar y generador de escritos (solicitud y queja por defecto de tramitación). No lo toca la tarea diaria y no usa `datos/`.
  - **Almacenamiento:** la constante `FIREBASE_CONFIG`, al inicio del `<script>`, está vacía. Mientras lo esté, todo se guarda en el `localStorage` de cada visitante (no es compartido, y la página lo advierte). Al pegar la configuración del proyecto de Firebase pasa sola a Firestore con `onSnapshot`: colección `reportes` (un documento por punto, ID `HM-…`) y documento `config/autoridades`. Las reglas sugeridas están en un desplegable dentro de la propia página, en la sección del mapa.
  - **Autoridades:** `AUT_SEED` en el script. `v:2` confirmado con fuente de 2026, `v:1` dato del inicio de la gestión 2023 por verificar, ausente = sin dato. Es editable desde la página (botón «Editar autoridad») y se importa/exporta como JSON. **Pendiente:** cargar las autoridades electas el 4/10/2026, que asumen el 1/1/2027; el registro actual es de la gestión 2023-2026. Verificar siempre en InfoGob (JNE) antes de difundir una ficha: atribuir responsabilidad a la persona equivocada es el riesgo principal de esta página.
  - **Datos de demostración:** `seedDemo()` genera ~450 reportes ficticios marcados `demo:true`, con casilla para apagarlos. No son datos reales; no los uses en informes ni en prensa.
- `presentacion/`: diapositivas (JPG + PDF) de la ponencia en la Semana de la Integridad 2026 (11/12/2026). Es contenido fijo; no lo toca la tarea diaria. **Versiones:** cada cambio es una versión nueva en su carpeta (`presentacion/vN/` con `diapositiva-N.jpg` y `Politon-Alertas-participacion-vN.pdf`) y `index.html` muestra la vigente; las anteriores no se borran (la v2 está en la raíz de `presentacion/`, con su página `v2.html`). El modo presentación (diapositivas, control desde el celular, QR en grande) vive en politon.pe/joseguzman/ponencias/ciencia-politica/innovacion-civica-integridad/ (repo `elpoliton/joseguzman`).

## Registro de cambios
- 2026-12-19: portada más dinámica (encabezado animado, cifras, cinta de fechas, «Ver más» en cada alerta, aparición al hacer scroll) y nueva página `presupuesto-participativo/` con mapa de Lima Metropolitana (`datos/pp-lima.json`) y propuestas inspiradas en el Participatory Budgeting Project.
- 2026-12-11 (noche): suscripción con región, provincia y distrito (ubigeo nacional) y `enviar.php` para enviar el boletín por correo vía cron del cPanel.
- 2026-12-11 (noche): el formulario de suscripción pide nombre y distrito (lista de distritos de Lima y Callao, con texto libre).
- 2026-12-11 (noche): nueva página `huecometro/` — observatorio ciudadano de la vía pública con reportes, apoyos, mapa de calor, informe por distrito con alcalde responsable y generador de escritos. Enlazada en el menú, el pie y el sitemap. Firebase pendiente de conectar; mientras tanto guarda en `localStorage`. (Sí vive en este repo, al contrario de lo que decía la nota de la presentación v4.)
- 2026-12-11 (noche): presentación v4 en `presentacion/v4/` (la última diapositiva solo menciona las propuestas de la AML y enlaza a politon.pe/participacion y al Huecómetro, `/huecometro/`); v3 conservada en `v3.html` + `v3/`.
- 2026-12-11 (noche): presentación v3 (última diapositiva con las propuestas de participación ciudadana en la AML) en `presentacion/v3/`; la v2 se conserva (`v2.html`). Botón «▶ Presentar como diapositivas» hacia la ponencia en politon.pe/joseguzman.
- 2026-12-11 (noche): favicon nuevo y manifiesto, SEO (canonical, Open Graph, JSON-LD, sitemap) y página `presentacion/` con la ponencia de la Semana de la Integridad 2026.
- 2026-12-11 (tarde): modo día/noche, boletín del día con archivo, sección de tareas, suscripción por correo (PHP) y asistente sin IA. Secretos FTP configurados (cuenta FTP limitada a politon.pe/participacion, FTP_DIR=./).
- 2026-12-11: creación del repositorio con la web inicial (index.html, contenido.js, validar.py, workflow FTP) y las primeras 7 alertas.
