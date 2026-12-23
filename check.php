<?php
// TEMPORARY diagnostic. Upload to public_html/management, open /check.php?key=abnexa, then DELETE it.
if (($_GET['key'] ?? '') !== 'abnexa') { http_response_code(404); exit; }
header('Content-Type: text/plain; charset=utf-8');
ini_set('display_errors', '1'); error_reporting(E_ALL);
$ok = fn ($b) => $b ? 'OK  ' : 'FAIL';

echo "== PHP ==\n";
echo $ok(version_compare(PHP_VERSION, '8.2.0', '>=')), ' PHP '.PHP_VERSION." (need 8.2+)\n";
foreach (['pdo_mysql', 'mbstring', 'openssl', 'tokenizer', 'xml', 'ctype', 'json', 'fileinfo', 'curl'] as $e) {
    echo $ok(extension_loaded($e)), " ext $e\n";
}

echo "\n== Laravel folder ==\n";
$base = null;
foreach (['managemant_laravel', 'management_laravel', 'abnexa-app'] as $n) {
    foreach (['/..', '/../..', '/../../..', '/../../../..'] as $up) {
        if (is_dir(__DIR__.$up.'/'.$n)) { $base = realpath(__DIR__.$up.'/'.$n); break 2; }
    }
}
echo $ok((bool) $base), ' folder: '.($base ?: 'NOT FOUND (must sit beside public_html)')."\n";
if (! $base) exit;
echo $ok(is_file("$base/vendor/autoload.php")), " vendor/autoload.php\n";
echo $ok(is_file("$base/bootstrap/app.php")), " bootstrap/app.php\n";
echo $ok(is_file("$base/.env")), " .env file\n";

echo "\n== Writable folders ==\n";
foreach (['storage', 'storage/logs', 'storage/framework', 'storage/framework/cache', 'storage/framework/sessions', 'storage/framework/views', 'bootstrap/cache'] as $d) {
    echo $ok(is_dir("$base/$d") && is_writable("$base/$d")), " $d".(is_dir("$base/$d") ? '' : ' (MISSING)')."\n";
}
echo $ok(is_writable(__DIR__.'/uploads') || is_dir(__DIR__.'/uploads')), " uploads/\n";

echo "\n== .env ==\n";
$env = [];
if (is_file("$base/.env")) {
    foreach (file("$base/.env", FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $l) {
        if ($l[0] === '#' || ! str_contains($l, '=')) continue;
        [$k, $v] = explode('=', $l, 2); $env[trim($k)] = trim($v, " \t\"'");
    }
}
foreach (['APP_KEY', 'APP_ENV', 'APP_URL', 'DB_HOST', 'DB_DATABASE', 'DB_USERNAME'] as $k) {
    $v = $env[$k] ?? '';
    echo $ok($v !== '' && ! str_contains($v, '__')), " $k = ".($k === 'APP_KEY' ? ($v ? substr($v, 0, 10).'...' : '(empty)') : $v)."\n";
}
echo $ok(($env['DB_PASSWORD'] ?? 'CHANGE_ME') !== 'CHANGE_ME' && ($env['DB_PASSWORD'] ?? '') !== ''), " DB_PASSWORD ".(($env['DB_PASSWORD'] ?? '') === 'CHANGE_ME' ? '(still CHANGE_ME!)' : '(set)')."\n";

echo "\n== Database ==\n";
try {
    $pdo = new PDO("mysql:host={$env['DB_HOST']};port=".($env['DB_PORT'] ?? 3306).";dbname={$env['DB_DATABASE']}", $env['DB_USERNAME'], $env['DB_PASSWORD'] ?? '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    echo "OK   connected\n";
    $t = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    echo $ok(count($t) >= 15), ' tables: '.count($t).(count($t) < 15 ? ' (import abnexa_database_*.sql!)' : '')."\n";
    if (in_array('users', $t)) echo 'OK   users: '.$pdo->query('select count(*) from users')->fetchColumn()."\n";
} catch (Throwable $e) {
    echo 'FAIL '.$e->getMessage()."\n";
}

echo "\n== Boot Laravel ==\n";
try {
    require "$base/vendor/autoload.php";
    $app = require "$base/bootstrap/app.php";
    $app->usePublicPath(__DIR__);
    $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
    echo 'OK   booted; users in DB: '.App\Models\User::count()."\n";
} catch (Throwable $e) {
    echo 'FAIL '.get_class($e).': '.$e->getMessage()."\n     at ".$e->getFile().':'.$e->getLine()."\n";
}

echo "\n== Last log lines ==\n";
$logs = glob("$base/storage/logs/*.log");
if ($logs) { sort($logs); $lines = file(end($logs)); echo implode('', array_slice($lines, -25)); } else echo "(no log files)\n";
