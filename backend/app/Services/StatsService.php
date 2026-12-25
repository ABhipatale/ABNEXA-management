<?php

namespace App\Services;

use App\Models\Client;
use App\Models\Payment;
use App\Models\ServiceActivity;
use App\Models\Subscription;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/**
 * Every revenue figure comes from CONFIRMED payments (status = paid, dated by paid_at).
 */
class StatsService
{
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

    public function dashboard(): array
    {
        $today = today();
        $monthStart = $today->copy()->startOfMonth();
        $yearStart = $today->copy()->startOfYear();
        $mrr = $this->mrr();
        $methods = $this->methodBreakdown();

        // Charts -----------------------------------------------------------------
        $monthly = collect(range(11, 0))->map(function ($i) use ($today) {
            $m = $today->copy()->startOfMonth()->subMonthsNoOverflow($i);

            return [
                'label' => $m->format('M y'),
                'revenue' => $this->collected($m, $m->copy()->endOfMonth()),
            ];
        })->values();

        $yearly = collect(range(4, 0))->map(fn ($i) => [
            'label' => (string) ($today->year - $i),
            'revenue' => $this->collected(
                Carbon::create($today->year - $i, 1, 1),
                Carbon::create($today->year - $i, 12, 31)
            ),
        ])->values();

        // Expected (due) vs collected per month, last 6 months.
        $collection = collect(range(5, 0))->map(function ($i) use ($today) {
            $m = $today->copy()->startOfMonth()->subMonthsNoOverflow($i);
            $expected = (float) Payment::whereIn('status', ['pending', 'paid'])
                ->whereBetween('due_date', [$m->toDateString(), $m->copy()->endOfMonth()->toDateString()])
                ->sum('amount');

            return ['label' => $m->format('M'), 'expected' => $expected, 'collected' => $this->collected($m, $m->copy()->endOfMonth())];
        })->values();

        $upcoming = Payment::pending()->with('client:id,name,business_name', 'subscription:id,title,billing_frequency')
            ->whereBetween('due_date', [$today->toDateString(), $today->copy()->addDays(30)->toDateString()])
            ->orderBy('due_date')->get();

        $expiring = Subscription::with('client:id,name,business_name')
            ->where('status', 'active')->whereNotNull('end_date')
            ->whereBetween('end_date', [$today->toDateString(), $today->copy()->addDays(30)->toDateString()])
            ->orderBy('end_date')->get();

        return [
            'stats' => [
                'total_clients' => Client::count(),
                'active_clients' => Client::where('is_active', true)->count(),
                'active_services' => Subscription::where('status', 'active')->count(),
                'mrr' => $mrr,
                'arr' => round($mrr * 12, 2),
                'revenue_this_year' => $this->collected($yearStart, $today),
                'revenue_this_month' => $this->collected($monthStart, $today),
                'total_collected' => $this->collected(),
                'todays_collection' => $this->collected($today, $today),
                'upcoming_renewals_count' => $upcoming->count(),
                'upcoming_renewals_amount' => (float) $upcoming->sum('amount'),
                'expiring_count' => $expiring->count(),
                'online_revenue' => $methods['online'],
                'offline_revenue' => $methods['offline'],
                ...$this->pending(),
            ],
            'charts' => ['monthly' => $monthly, 'yearly' => $yearly, 'collection' => $collection],
            'upcoming_renewals' => $upcoming->take(8)->values(),
            'overdue' => Payment::overdue()->with('client:id,name,business_name', 'subscription:id,title')->orderBy('due_date')->limit(8)->get(),
            'top_dues' => $this->topDues(),
            'expiring_services' => $expiring->take(8)->values(),
            'recent_activities' => $this->recentActivity(),
        ];
    }

    /** Clients who owe the most: remaining and overdue amounts, most overdue first. */
    private function topDues(int $limit = 6): Collection
    {
        return Payment::pending()->with('client:id,name,business_name')->get()
            ->groupBy('client_id')
            ->map(fn ($g) => [
                'client_id' => $g->first()->client_id,
                'client' => $g->first()->client->display_name,
                'remaining' => (float) $g->sum('amount'),
                'overdue' => (float) $g->filter(fn ($p) => $p->due_date->lt(today()))->sum('amount'),
                'items' => $g->count(),
                'oldest_due' => $g->min(fn ($p) => $p->due_date->toDateString()),
            ])
            ->sortBy([['overdue', 'desc'], ['remaining', 'desc']])
            ->take($limit)->values();
    }

    private function recentActivity(): Collection
    {
        $work = ServiceActivity::with('client:id,name,business_name')->latest('activity_date')->latest('id')->limit(8)->get()
            ->map(fn ($a) => [
                'kind' => 'work', 'date' => $a->activity_date->toDateString(), 'title' => $a->title,
                'client' => $a->client->display_name, 'status' => $a->status, 'client_id' => $a->client_id,
            ]);
        $paid = Payment::paid()->with('client:id,name,business_name', 'subscription:id,title')->latest('paid_at')->latest('id')->limit(8)->get()
            ->map(fn ($p) => [
                'kind' => 'payment', 'date' => $p->paid_at->toDateString(), 'title' => 'Payment received · '.$p->subscription->title,
                'client' => $p->client->display_name, 'amount' => (float) $p->amount, 'client_id' => $p->client_id,
            ]);

        return $work->concat($paid)->sortByDesc('date')->take(10)->values();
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
                    'key' => (string) $p->id, 'label' => $p->client->display_name.' · '.$p->subscription->title,
                    'due_date' => $p->due_date->toDateString(), 'status' => $p->display_status, 'revenue' => (float) $p->amount, 'count' => 1,
                ])->values(),
            default => abort(404, 'Unknown report'),
        };

        return [
            'type' => $type, 'from' => $from->toDateString(), 'to' => $to->toDateString(),
            'total' => $type === 'pending' ? (float) $rows->sum('revenue') : $total,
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
        $renew = Payment::pending()->whereBetween('due_date', [$now->copy()->startOfMonth()->toDateString(), $now->copy()->endOfMonth()->toDateString()]);

        $message = implode("\n", [
            "Abnexa monthly summary - {$from->format('F Y')}",
            'Total income: '.$this->inr($this->collected($from, $to)),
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
