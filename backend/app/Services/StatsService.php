<?php

namespace App\Services;

use App\Models\Client;
use App\Models\Payment;
use App\Models\Subscription;
use App\Models\Transaction;
use App\Models\UdhariPerson;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/**
 * Every revenue figure comes from CONFIRMED payments (status = paid, dated by paid_at).
 */
class StatsService
{
    public function __construct(private MoneyService $money) {}

    public function collected(?Carbon $from = null, ?Carbon $to = null, array $where = []): float
    {
        return (float) $this->paidQuery($from, $to)->where($where)->sum('amount');
    }

    private function paidQuery(?Carbon $from, ?Carbon $to)
    {
        $q = Payment::paid();
        if ($from) {
            $q->whereDate('paid_at', '>=', $from->toDateString());
        }
        if ($to) {
            $q->whereDate('paid_at', '<=', $to->toDateString());
        }

        return $q;
    }

    /** @return array{online:float,offline:float,cash:float,upi:float,bank_transfer:float,other:float} */
    public function methodBreakdown(?Carbon $from = null, ?Carbon $to = null): array
    {
        $rows = $this->paidQuery($from, $to)->get(['amount', 'payment_method', 'payment_mode']);

        $sum = fn ($col, $val) => (float) $rows->where($col, $val)->sum('amount');

        return [
            'online' => $sum('payment_method', 'online'),
            'offline' => $sum('payment_method', 'offline'),
            'cash' => $sum('payment_mode', 'cash'),
            'upi' => $sum('payment_mode', 'upi'),
            'bank_transfer' => $sum('payment_mode', 'bank_transfer'),
            'other' => $sum('payment_mode', 'other'),
        ];
    }

    public function pending(): array
    {
        return [
            'pending_total' => (float) Payment::pending()->sum('amount'),
            'pending_count' => Payment::pending()->count(),
            'overdue_total' => (float) Payment::overdue()->sum('amount'),
            'overdue_count' => Payment::overdue()->count(),
        ];
    }

    /** Monthly recurring revenue: every active recurring plan normalised to one month. */
    public function mrr(): float
    {
        return round(Subscription::where('status', 'active')->get()->sum(fn ($s) => match ($s->billing_frequency) {
            'monthly' => (float) $s->amount,
            'quarterly' => (float) $s->amount / 3,
            'yearly' => (float) $s->amount / 12,
            'custom' => $s->custom_interval_days ? (float) $s->amount * 30.4375 / $s->custom_interval_days : 0,
            default => 0,
        }), 2);
    }

    /** Client payments received in each of the last $count months, oldest first, empty months included. */
    public function revenueByMonth(int $count): Collection
    {
        $from = today()->startOfMonth()->subMonthsNoOverflow($count - 1);
        $paid = $this->paidQuery($from, today()->endOfMonth())->get(['amount', 'paid_at'])->groupBy(fn ($p) => $p->paid_at->format('Y-m'));

        return collect(range(0, $count - 1))->map(function ($i) use ($from, $paid) {
            $m = $from->copy()->addMonthsNoOverflow($i);

            return ['label' => $m->format('M'), 'revenue' => (float) ($paid->get($m->format('Y-m'))?->sum('amount') ?? 0)];
        });
    }

    /** What the owner needs on opening the app: this month, what is late, what is coming, what just happened. */
    public function dashboard(): array
    {
        $today = today();
        $trendFrom = $today->copy()->startOfMonth()->subMonthsNoOverflow(5);
        $months = collect($this->money->byMonth($trendFrom, $today))->keyBy('key');
        $with = ['client:id,name,business_name,mobile,whatsapp', 'subscription:id,title,billing_frequency'];
        $promised = UdhariPerson::withBalance()->whereNotNull('settle_on')->whereDate('settle_on', '<=', $today)->orderBy('settle_on')->get()
            ->filter(fn ($p) => $p->balance() != 0)->take(6)
            ->map(fn ($p) => ['id' => $p->id, 'name' => $p->name, 'mobile' => $p->mobile, 'settle_on' => $p->settle_on->toDateString(), 'balance' => $p->balance()]);

        return [
            'month' => $this->money->totals($today->copy()->startOfMonth(), $today),
            'balance' => $this->money->balance(),
            'trend' => collect(range(0, 5))->map(function ($i) use ($trendFrom, $months) {
                $m = $trendFrom->copy()->addMonthsNoOverflow($i);

                return ['label' => $m->format('M'), 'income' => 0.0, 'expense' => 0.0, 'profit' => 0.0, ...collect($months->get($m->format('Y-m')))->except('label', 'key')];
            }),
            'revenue' => $this->revenueByMonth(12),
            'methods' => collect($this->methodBreakdown())->only('online', 'offline'),
            'dues' => $this->pending(),
            'bills' => $this->money->bills(),
            'udhari' => $this->money->udhari(),
            'late' => [
                'dues' => Payment::overdue()->with($with)->orderBy('due_date')->limit(6)->get(),
                'bills' => Transaction::unpaid()->where('type', 'out')->whereDate('due_on', '<=', $today)->orderBy('due_on')->limit(6)->get(),
                'udhari' => $promised->values(),
            ],
            'coming' => [
                'dues' => Payment::pending()->with($with)->whereDate('due_date', '>=', $today)->whereDate('due_date', '<=', $today->copy()->addDays(14))->orderBy('due_date')->limit(8)->get(),
                'bills' => Transaction::unpaid()->where('type', 'out')->whereDate('due_on', '>', $today)->whereDate('due_on', '<=', $today->copy()->addDays(14))->orderBy('due_on')->limit(8)->get(),
            ],
            'expiring' => Subscription::with('client:id,name,business_name')->where('status', 'active')->whereNotNull('end_date')
                ->whereDate('end_date', '<=', $today->copy()->addDays(30))->orderBy('end_date')->limit(6)->get(),
            'recent' => $this->money->rows($today->copy()->subDays(60), $today)->take(8)->values(),
            'business' => [
                'active_clients' => Client::where('is_active', true)->count(),
                'active_services' => Subscription::where('status', 'active')->count(),
                'mrr' => $this->mrr(),
            ],
        ];
    }

    // Reports --------------------------------------------------------------------

    /** @return array<string,mixed> */
    public function report(string $type, Carbon $from, Carbon $to): array
    {
        $paid = $this->paidQuery($from, $to)->with('client:id,name,business_name', 'subscription:id,title,service_id', 'subscription.service:id,name')->get();
        $total = (float) $paid->sum('amount');

        $group = fn (Collection $items, callable $key, callable $label) => $items->groupBy($key)->map(fn ($g, $k) => [
            'key' => (string) $k, 'label' => $label($g->first(), $k), 'count' => $g->count(), 'revenue' => (float) $g->sum('amount'),
        ])->values();

        $rows = match ($type) {
            'daily' => $group($paid, fn ($p) => $p->paid_at->format('Y-m-d'), fn ($p) => $p->paid_at->format('d M Y'))->sortBy('key')->values(),
            'weekly' => $group($paid, fn ($p) => $p->paid_at->copy()->startOfWeek()->format('Y-m-d'), fn ($p) => 'Week of '.$p->paid_at->copy()->startOfWeek()->format('d M Y'))->sortBy('key')->values(),
            'monthly' => $group($paid, fn ($p) => $p->paid_at->format('Y-m'), fn ($p) => $p->paid_at->format('F Y'))->sortBy('key')->values(),
            'yearly' => $group($paid, fn ($p) => $p->paid_at->format('Y'), fn ($p) => $p->paid_at->format('Y'))->sortBy('key')->values(),
            'client' => $group($paid, fn ($p) => $p->client_id, fn ($p) => $p->client->display_name)->sortByDesc('revenue')->values(),
            'service' => $group($paid, fn ($p) => $p->subscription->service_id, fn ($p) => $p->subscription->service->name)->sortByDesc('revenue')->values(),
            'method' => collect($this->methodBreakdown($from, $to))->map(fn ($v, $k) => [
                'key' => $k, 'label' => ucwords(str_replace('_', ' ', $k)), 'count' => null, 'revenue' => $v,
            ])->values(),
            'pending' => Payment::pending()->with('client:id,name,business_name', 'subscription:id,title')->orderBy('due_date')->get()
                ->map(fn ($p) => [
                    'key' => (string) $p->id, 'label' => $p->client->display_name.', '.$p->subscription->title,
                    'due_date' => $p->due_date->toDateString(), 'status' => $p->display_status, 'revenue' => (float) $p->amount, 'count' => 1,
                ])->values(),
            'profit' => collect($this->money->byMonth($from, $to))->map(fn ($m) => $m + ['count' => null, 'revenue' => $m['profit']]),
            'expenses' => Transaction::where('type', 'out')->whereDate('paid_on', '>=', $from)->whereDate('paid_on', '<=', $to)->get()
                ->groupBy('category')->map(fn ($g, $k) => ['key' => $k, 'label' => $k, 'count' => $g->count(), 'revenue' => (float) $g->sum('amount')])
                ->sortByDesc('revenue')->values(),
            default => abort(404, 'Unknown report'),
        };

        return [
            'type' => $type, 'from' => $from->toDateString(), 'to' => $to->toDateString(),
            'total' => in_array($type, ['pending', 'profit', 'expenses']) ? round((float) $rows->sum('revenue'), 2) : $total,
            'rows' => $rows,
            'methods' => $this->methodBreakdown($from, $to),
        ];
    }

    // Owner summaries ----------------------------------------------------------------

    /**
     * Morning follow-up list: who to call today (most overdue first), what falls due today and this week.
     * Null when there is nothing to chase.
     *
     * @return array{key:string,title:string,message:string}|null
     */
    public function dailySummary(?Carbon $now = null): ?array
    {
        $now ??= now();
        $today = $now->copy()->startOfDay();
        $open = Payment::pending()->with('client:id,name,business_name,mobile')->get();
        $overdue = $open->filter(fn ($p) => $p->due_date->lt($today));
        $dueToday = $open->filter(fn ($p) => $p->due_date->isSameDay($today));
        $week = $open->filter(fn ($p) => $p->due_date->gt($today) && $p->due_date->lte($today->copy()->addDays(7)));
        if ($overdue->isEmpty() && $dueToday->isEmpty()) {
            return null;
        }

        $lines = ["Abnexa - today's follow-ups ({$today->format('d M')})"];
        $callList = $overdue->concat($dueToday)->groupBy('client_id')->map(fn ($g) => [
            'name' => $g->first()->client->display_name,
            'mobile' => $g->first()->client->mobile,
            'amount' => (float) $g->sum('amount'),
            'days' => (int) $g->max(fn ($p) => $p->due_date->diffInDays($today, false)),
        ])->sortByDesc('days')->values();
        $lines[] = 'Call today:';
        foreach ($callList->take(5) as $i => $c) {
            $when = $c['days'] > 0 ? "{$c['days']}d overdue" : 'due today';
            $lines[] = ($i + 1).". {$c['name']} {$this->inr($c['amount'])} ({$when}) {$c['mobile']}";
        }
        if ($callList->count() > 5) {
            $lines[] = '+'.($callList->count() - 5).' more in the Dues page';
        }
        $lines[] = 'Total overdue: '.$this->inr((float) $overdue->sum('amount'));
        $lines[] = 'Due in next 7 days: '.$this->inr((float) $week->sum('amount'));

        return ['key' => 'day-'.$today->format('Y-m-d'), 'title' => 'Daily follow-ups', 'message' => implode("\n", $lines)];
    }

    /** @return array{key:string,title:string,message:string} */
    public function weeklySummary(?Carbon $now = null): array
    {
        $now ??= now();
        $from = $now->copy()->startOfWeek()->subWeek();
        $to = $from->copy()->endOfWeek();
        $m = $this->methodBreakdown($from, $to);
        $p = $this->pending();
        $ahead = Payment::pending()->whereBetween('due_date', [$now->copy()->startOfWeek()->toDateString(), $now->copy()->endOfWeek()->toDateString()]);

        $message = implode("\n", [
            "Abnexa weekly summary ({$from->format('d M')} - {$to->format('d M')})",
            'Collected: '.$this->inr($this->collected($from, $to)),
            'Online: '.$this->inr($m['online']).' | Offline: '.$this->inr($m['offline']),
            "Pending: {$p['pending_count']} ({$this->inr($p['pending_total'])})",
            "Overdue: {$p['overdue_count']} ({$this->inr($p['overdue_total'])})",
            'Renewals this week: '.(clone $ahead)->count().' ('.$this->inr((float) (clone $ahead)->sum('amount')).')',
        ]);

        return ['key' => 'week-'.$from->format('o-\WW'), 'title' => 'Weekly summary', 'message' => $message];
    }

    /** @return array{key:string,title:string,message:string} */
    public function monthlySummary(?Carbon $now = null): array
    {
        $now ??= now();
        $from = $now->copy()->startOfMonth()->subMonthNoOverflow();
        $to = $from->copy()->endOfMonth();
        $m = $this->methodBreakdown($from, $to);
        $p = $this->pending();
        $paid = $this->paidQuery($from, $to)->with('subscription:id,billing_frequency')->get();
        $yearlyColl = (float) $paid->filter(fn ($x) => $x->subscription->billing_frequency === 'yearly')->sum('amount');
        $monthlyColl = (float) $paid->filter(fn ($x) => $x->subscription->billing_frequency === 'monthly')->sum('amount');
        $t = $this->money->totals($from, $to);
        $renew = Payment::pending()->whereBetween('due_date', [$now->copy()->startOfMonth()->toDateString(), $now->copy()->endOfMonth()->toDateString()]);

        $message = implode("\n", [
            "Abnexa monthly summary - {$from->format('F Y')}",
            'Client payments: '.$this->inr($t['clients']).' | Other income: '.$this->inr($t['other_income']),
            'Expenses: '.$this->inr($t['expense']).' | Profit: '.$this->inr($t['profit']),
            'Monthly plans: '.$this->inr($monthlyColl).' | Yearly plans: '.$this->inr($yearlyColl),
            'Online: '.$this->inr($m['online']).' | Offline: '.$this->inr($m['offline']),
            "Pending: {$p['pending_count']} ({$this->inr($p['pending_total'])})",
            "Overdue: {$p['overdue_count']} ({$this->inr($p['overdue_total'])})",
            'Renewals this month: '.(clone $renew)->count().' ('.$this->inr((float) (clone $renew)->sum('amount')).')',
            'Active clients: '.Client::where('is_active', true)->count(),
        ]);

        return ['key' => 'month-'.$from->format('Y-m'), 'title' => 'Monthly summary', 'message' => $message];
    }

    private function inr(float $v): string
    {
        return '₹'.number_format($v, $v == floor($v) ? 0 : 2);
    }
}
