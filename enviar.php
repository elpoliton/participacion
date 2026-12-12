<?php
// Envía por correo el boletín del día a los suscriptores activos.
// Solo funciona desde la línea de comandos (tarea cron del cPanel); desde el navegador responde 403.
//   php enviar.php                     → envía el boletín de hoy (hora de Lima) a quien aún no lo recibió
//   php enviar.php --prueba=tu@correo  → envía el último boletín solo a ese correo (no marca nada como enviado)
//   php enviar.php --fecha=AAAA-MM-DD  → envía el boletín de esa fecha
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Prohibido');
}
date_default_timezone_set('America/Lima');

const REMITENTE = 'alertas@politon.pe';
const NOMBRE_REMITENTE = 'POLITON · Alertas de participación';
const WEB = 'https://politon.pe/participacion/';
const MAX_POR_CORRIDA = 300; // límite prudente para hosting compartido; el resto sale en la siguiente corrida

$opts = getopt('', ['prueba:', 'fecha:']);
$privado = dirname(__DIR__, 2) . '/datos_privados';
$csv = $privado . '/suscriptores_participacion.csv';
$registro = $privado . '/envios_participacion.json';
$log = $privado . '/envios_participacion.log';

function anotar($txt) {
    global $log;
    @file_put_contents($log, date('c') . ' ' . $txt . "\n", FILE_APPEND | LOCK_EX);
    echo $txt . "\n";
}

$boletines = json_decode(@file_get_contents(__DIR__ . '/datos/boletines.json'), true) ?: [];
usort($boletines, fn($a, $b) => strcmp($b['fecha'], $a['fecha']));
if (isset($opts['prueba'])) {
    $boletin = $boletines[0] ?? null;
} else {
    $fecha = $opts['fecha'] ?? date('Y-m-d');
    $boletin = null;
    foreach ($boletines as $b) { if ($b['fecha'] === $fecha) { $boletin = $b; break; } }
}
if (!$boletin) {
    anotar('Sin boletín para enviar (' . ($opts['fecha'] ?? date('Y-m-d')) . ').');
    exit(0);
}

// Formato simple → HTML (### título, #### subtítulo, **negrita**, [texto](url), listas con "- ")
function linea($s) {
    $s = htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
    $s = preg_replace('/\*\*(.+?)\*\*/', '<strong>$1</strong>', $s);
    return preg_replace('/\[([^\]]+)\]\((https?:[^)\s]+)\)/', '<a href="$2" style="color:#c53030">$1</a>', $s);
}
function a_html($txt) {
    $html = ''; $lista = false;
    foreach (explode("\n", $txt) as $l) {
        $t = trim($l);
        if (strpos($t, '- ') === 0) { if (!$lista) { $html .= '<ul style="padding-left:20px;margin:6px 0">'; $lista = true; } $html .= '<li style="margin:4px 0">' . linea(substr($t, 2)) . '</li>'; continue; }
        if ($lista) { $html .= '</ul>'; $lista = false; }
        if ($t === '') continue;
        if (strpos($t, '#### ') === 0) $html .= '<h3 style="font-size:16px;margin:16px 0 4px">' . linea(substr($t, 5)) . '</h3>';
        elseif (strpos($t, '### ') === 0) $html .= '<h2 style="font-size:19px;margin:22px 0 8px;color:#1d1b18">' . linea(substr($t, 4)) . '</h2>';
        else $html .= '<p style="margin:6px 0">' . linea($t) . '</p>';
    }
    if ($lista) $html .= '</ul>';
    return $html;
}
function a_texto($txt) {
    $txt = preg_replace('/\[([^\]]+)\]\((https?:[^)\s]+)\)/', '$1 ($2)', $txt);
    return str_replace(['**', '#### ', '### '], ['', '', ''], $txt);
}

$cuerpoHtml = a_html($boletin['contenido']);
$cuerpoTexto = a_texto($boletin['contenido']);
$asunto = 'Alertas de participación · ' . date('d/m', strtotime($boletin['fecha'])) . ': ' . $boletin['titulo'];

function enviar_a($email, $nombre, $token) {
    global $cuerpoHtml, $cuerpoTexto, $asunto;
    $baja = WEB . 'baja.php?t=' . $token;
    $saludo = $nombre !== '' ? 'Hola, ' . $nombre . ':' : 'Hola:';
    $limite = 'b' . bin2hex(random_bytes(8));
    $html = '<!doctype html><html><body style="margin:0;background:#f7f5f0;font-family:Arial,sans-serif;color:#1d1b18">'
        . '<div style="max-width:640px;margin:0 auto;padding:24px;background:#ffffff">'
        . '<div style="font-size:12px;font-weight:bold;letter-spacing:1px;color:#c53030;text-transform:uppercase">POLITON · Fortaleciendo la Democracia</div>'
        . '<h1 style="font-size:22px;margin:8px 0 16px">Alertas de participación ciudadana</h1>'
        . '<p>' . htmlspecialchars($saludo, ENT_QUOTES, 'UTF-8') . '</p>' . $cuerpoHtml
        . '<p style="margin-top:24px"><a href="' . WEB . '" style="background:#c53030;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold">Ver todas las alertas</a></p>'
        . '<p style="font-size:12px;color:#625d55;margin-top:28px">Recibes este correo porque te suscribiste en politon.pe/participacion. <a href="' . $baja . '" style="color:#625d55">Darme de baja</a>.</p>'
        . '</div></body></html>';
    $texto = $saludo . "\n\n" . $cuerpoTexto . "\n\nVer todas las alertas: " . WEB . "\nDarme de baja: " . $baja . "\n";
    $mensaje = "--$limite\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($texto))
        . "--$limite\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($html))
        . "--$limite--\r\n";
    $cabeceras = 'From: =?UTF-8?B?' . base64_encode(NOMBRE_REMITENTE) . '?= <' . REMITENTE . ">\r\n"
        . 'Reply-To: ' . REMITENTE . "\r\n"
        . "MIME-Version: 1.0\r\n"
        . "Content-Type: multipart/alternative; boundary=\"$limite\"\r\n"
        . 'List-Unsubscribe: <' . $baja . ">\r\n"
        . "List-Unsubscribe-Post: List-Unsubscribe=One-Click\r\n";
    return mail($email, '=?UTF-8?B?' . base64_encode($asunto) . '?=', $mensaje, $cabeceras, '-f' . REMITENTE);
}

// Modo prueba: un solo correo
if (isset($opts['prueba'])) {
    $correo = filter_var($opts['prueba'], FILTER_VALIDATE_EMAIL);
    if (!$correo) { anotar('Correo de prueba inválido.'); exit(1); }
    $ok = enviar_a($correo, 'prueba', str_repeat('0', 32));
    anotar(($ok ? 'Prueba enviada a ' : 'Falló la prueba a ') . $correo . ' (boletín ' . $boletin['fecha'] . ')');
    exit($ok ? 0 : 1);
}

if (!is_file($csv)) { anotar('Aún no hay suscriptores.'); exit(0); }
$enviados = json_decode(@file_get_contents($registro), true) ?: [];
$ya = array_flip($enviados[$boletin['fecha']] ?? []);
$fp = fopen($csv, 'r');
fgetcsv($fp); // cabecera
$n = 0; $fallos = 0;
while (($f = fgetcsv($fp)) !== false) {
    $email = $f[0] ?? ''; $token = $f[2] ?? ''; $estado = $f[3] ?? ''; $nombre = $f[4] ?? '';
    if ($estado !== 'activo' || isset($ya[$email]) || !filter_var($email, FILTER_VALIDATE_EMAIL)) continue;
    if ($n >= MAX_POR_CORRIDA) break;
    if (enviar_a($email, $nombre, $token)) { $enviados[$boletin['fecha']][] = $email; $ya[$email] = 1; $n++; }
    else { $fallos++; }
    usleep(300000);
}
fclose($fp);
// Guarda solo los últimos 30 días de registro
krsort($enviados);
$enviados = array_slice($enviados, 0, 30, true);
file_put_contents($registro, json_encode($enviados), LOCK_EX);
@chmod($registro, 0600);
anotar("Boletín {$boletin['fecha']}: $n enviados, $fallos fallidos.");
