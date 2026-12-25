<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CashBalance;
use App\Services\MoneyService;
use Carbon\Carbon;
use Illuminate\Http\Request;

class MoneyController extends Controller
{
    public function __construct(private MoneyService $money) {}

    /** The cashbook for a period: every rupee in and out, with totals. */
    public function index(Request $request)
    {
        $d = $request->validate([
            'from' => 'nullable|date', 'to' => 'nullable|date|after_or_equal:from',
            'kind' => 'nullable|in:in,out,client,udhari', 'search' => 'nullable|string|max:100',
        ]);
        $from = Carbon::parse($d['from'] ?? today()->startOfMonth());
        $to = Carbon::parse($d['to'] ?? today());

        return [
            'from' => $from->toDateString(), 'to' => $to->toDateString(),
            'rows' => $this->money->rows($from, $to, $d['kind'] ?? null, $d['search'] ?? null),
            'totals' => $this->money->totals($from, $to),
            'balance' => $this->money->balance(),
            'bills' => $this->money->bills(),
        ];
    }

    /** The owner counted their money: start from this figure. */
    public function setBalance(Request $request)
    {
        $d = $request->validate([
            'cash' => 'required|numeric|min:-9999999999|max:9999999999',
            'bank' => 'required|numeric|min:-9999999999|max:9999999999',
        ]);
        CashBalance::create($d + ['counted_on' => today()->toDateString()]);

        return $this->money->balance();
    }
}
