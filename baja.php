<?php
// Baja de la lista: baja.php?t=<token_baja>. El token va en el enlace de cada correo enviado.
header('Content-Type: text/html; charset=utf-8');
$token = preg_replace('/[^a-f0-9]/', '', $_GET['t'] ?? '');
$archivo = dirname(__DIR__, 2) . '/datos_privados/suscriptores_participacion.csv';
$hecho = false;
if (strlen($token) === 32 && is_file($archivo)) {
    $fp = fopen($archivo, 'c+');
    flock($fp, LOCK_EX);
    $filas = [];
    while (($f = fgetcsv($fp)) !== false) {
        if (($f[2] ?? '') === $token && ($f[3] ?? '') !== 'baja') { $f[3] = 'baja'; $hecho = true; }
        $filas[] = $f;
    }
    if ($hecho) {
        ftruncate($fp, 0); rewind($fp);
        foreach ($filas as $f) { fputcsv($fp, $f); }
    }
    flock($fp, LOCK_UN); fclose($fp);
}
?><!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Baja de alertas · POLITON</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:560px;margin:60px auto;padding:0 16px;background:#f7f5f0;color:#1d1b18}@media (prefers-color-scheme:dark){body{background:#141311;color:#f1ede6}}</style></head>
<body><h1><?= $hecho ? 'Te diste de baja' : 'Enlace no válido' ?></h1>
<p><?= $hecho ? 'Ya no recibirás las alertas de participación ciudadana de POLITON.' : 'El enlace de baja no es válido o ya fue usado.' ?></p>
<p><a href="./">Volver a las alertas</a></p></body></html>
