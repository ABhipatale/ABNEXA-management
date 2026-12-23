<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\StatsService;

class DashboardController extends Controller
{
    public function __invoke(StatsService $stats)
    {
        return $stats->dashboard();
    }
}
