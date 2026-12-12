<?php
// Registra correos para las alertas. La lista se guarda FUERA de la carpeta pública y nunca va al repositorio.
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function responder($ok, $mensaje, $codigo = 200) {
    http_response_code($codigo);
    echo json_encode(['ok' => $ok, 'mensaje' => $mensaje], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responder(false, 'Método no permitido.', 405);
}
// Campo trampa para robots
if (!empty($_POST['sitio'])) {
    responder(true, '¡Listo! Ya estás suscrito.');
}
$email = strtolower(trim($_POST['email'] ?? ''));
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254) {
    responder(false, 'Escribe un correo válido.', 400);
}
if (empty($_POST['acepto'])) {
    responder(false, 'Marca la casilla para aceptar el uso de tu correo.', 400);
}
// Nombre y ubigeo: texto simple, sin saltos de línea ni caracteres de fórmula al inicio (evita inyección en hojas de cálculo)
function limpiar($v, $max) {
    $v = trim(preg_replace('/[\r\n\t]+/', ' ', strip_tags((string)$v)));
    $v = ltrim($v, "=+-@");
    return mb_substr($v, 0, $max);
}
$nombre = limpiar($_POST['nombre'] ?? '', 80);
$region = limpiar($_POST['region'] ?? '', 80);
$provincia = limpiar($_POST['provincia'] ?? '', 80);
$distrito = limpiar($_POST['distrito'] ?? '', 80);
if ($nombre === '') {
    responder(false, 'Escribe tu nombre.', 400);
}
// Región, provincia y distrito deben existir en el ubigeo (assets/ubigeo.json)
$ubigeo = json_decode(@file_get_contents(__DIR__ . '/assets/ubigeo.json'), true) ?: [];
if (!isset($ubigeo[$region][$provincia]) || !in_array($distrito, $ubigeo[$region][$provincia], true)) {
    responder(false, 'Elige tu región, provincia y distrito de la lista.', 400);
}

// Carpeta privada: dos niveles arriba de /politon.pe/participacion (es decir, /home/<usuario>/datos_privados)
$dir = dirname(__DIR__, 2) . '/datos_privados';
if (!is_dir($dir) && !@mkdir($dir, 0700, true)) {
    responder(false, 'No se pudo registrar tu correo. Inténtalo más tarde.', 500);
}
$archivo = $dir . '/suscriptores_participacion.csv';

// Límite simple: 5 intentos por IP cada hora
$ipHash = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . 'politon');
$limiteArchivo = $dir . '/limite_suscripcion.json';
$limites = is_file($limiteArchivo) ? (json_decode(@file_get_contents($limiteArchivo), true) ?: []) : [];
$ahora = time();
$limites = array_filter($limites, fn($t) => is_array($t) && count(array_filter($t, fn($x) => $x > $ahora - 3600)) > 0);
$intentos = array_values(array_filter($limites[$ipHash] ?? [], fn($x) => $x > $ahora - 3600));
if (count($intentos) >= 5) {
    responder(false, 'Demasiados intentos. Inténtalo en una hora.', 429);
}
$intentos[] = $ahora;
$limites[$ipHash] = $intentos;
@file_put_contents($limiteArchivo, json_encode($limites), LOCK_EX);

$fp = fopen($archivo, 'c+');
if (!$fp) {
    responder(false, 'No se pudo registrar tu correo. Inténtalo más tarde.', 500);
}
flock($fp, LOCK_EX);
$existe = false;
rewind($fp);
while (($fila = fgetcsv($fp)) !== false) {
    if (isset($fila[0]) && $fila[0] === $email && ($fila[3] ?? '') !== 'baja') {
        $existe = true;
        break;
    }
}
if (!$existe) {
    fseek($fp, 0, SEEK_END);
    if (ftell($fp) === 0) {
        fputcsv($fp, ['email', 'fecha', 'token_baja', 'estado', 'nombre', 'distrito', 'region', 'provincia']);
    }
    fputcsv($fp, [$email, date('c'), bin2hex(random_bytes(16)), 'activo', $nombre, $distrito, $region, $provincia]);
}
flock($fp, LOCK_UN);
fclose($fp);
@chmod($archivo, 0600);

responder(true, $existe ? 'Este correo ya estaba suscrito. ¡Gracias!' : '¡Listo! Ya estás suscrito a las alertas de participación ciudadana.');
