<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\StatsService;
use Carbon\Carbon;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function show(Request $request, string $type, StatsService $stats)
    {
        $data = $request->validate(['from' => 'nullable|date', 'to' => 'nullable|date|after_or_equal:from']);
        $from = Carbon::parse($data['from'] ?? today()->startOfMonth());
        $to = Carbon::parse($data['to'] ?? today());

        return $stats->report($type, $from, $to);
    }
}
