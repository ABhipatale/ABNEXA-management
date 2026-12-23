<?php

use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

// Find the private Laravel folder (outside the web folder) a few levels above.
$base = null;
foreach (['managemant_laravel', 'management_laravel', 'abnexa-app'] as $name) {
    foreach (['/..', '/../..', '/../../..', '/../../../..'] as $up) {
        if (is_file(__DIR__.$up.'/'.$name.'/vendor/autoload.php')) {
            $base = __DIR__.$up.'/'.$name;
            break 2;
        }
    }
}
if (! $base) {
    http_response_code(500);
    exit('Laravel folder (managemant_laravel) not found. See DEPLOY-BACKEND.md');
}

if (file_exists($maintenance = $base.'/storage/framework/maintenance.php')) {
    require $maintenance;
}

require $base.'/vendor/autoload.php';

/** @var Illuminate\Foundation\Application $app */
$app = require_once $base.'/bootstrap/app.php';
$app->usePublicPath(__DIR__);

$app->handleRequest(Request::capture());
