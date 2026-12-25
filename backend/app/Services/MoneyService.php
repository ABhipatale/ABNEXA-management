<?php

namespace App\Services;

use App\Models\CashBalance;
use App\Models\Payment;
use App\Models\Transaction;
use App\Models\UdhariEntry;
use App\Models\UdhariPerson;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/**
 * Every rupee in and out, from the three places it is recorded: client payments, transactions
 * (expenses / other income) and udhari. Profit is client payments + other income - expenses;
 * udhari moves cash but is never profit.
 */
class MoneyService
{
    /** @return Collection<int,array<string,mixed>> newest first */
    public function rows(Carbon $from, Carbon $to, ?string $kind = null, ?string $search = null): Collection
    {
        $range = [$from->toDateString(), $to->toDateString()];

        $rows = collect();
        if (! $kind || in_array($kind, ['in', 'client'])) {
            $rows = $rows->concat($this->between(Payment::paid(), 'paid_at', $range)->with('client:id,name,business_name', 'subscription:id,title')->get()->map(fn ($p) => [
                'key' => "payment-{$p->id}", 'source' => 'payment', 'id' => $p->id, 'direction' => 'in', 'kind' => 'client',
                'date' => $p->paid_at->toDateString(), 'title' => $p->client->display_name, 'detail' => $p->subscription->title,
                'amount' => (float) $p->amount, 'mode' => $p->payment_mode, 'client_id' => $p->client_id, 'at' => $p->updated_at,
            ]));
        }
        if ($kind !== 'udhari' && $kind !== 'client') {
            $rows = $rows->concat($this->between(Transaction::query(), 'paid_on', $range)->with('client:id,name,business_name')
                ->when($kind, fn ($q) => $q->where('type', $kind))->get()->map(fn ($t) => [
                    'key' => "transaction-{$t->id}", 'source' => 'transaction', 'id' => $t->id, 'direction' => $t->type,
                    'kind' => $t->type === 'out' ? 'expense' : 'income', 'date' => $t->paid_on->toDateString(), 'title' => $t->title,
                    'detail' => collect([$t->category !== $t->title ? $t->category : null, $t->party, $t->client?->display_name])->filter()->implode(', '),
                    'amount' => (float) $t->amount, 'mode' => $t->payment_mode, 'client_id' => $t->client_id, 'at' => $t->recorded_at,
                    'record' => $t,
                ]));
        }
        if ($kind !== 'client') {
            $rows = $rows->concat($this->between(UdhariEntry::query(), 'entry_date', $range)->with('person:id,name')
                ->when($kind === 'in', fn ($q) => $q->where('type', 'got'))->when($kind === 'out', fn ($q) => $q->where('type', 'gave'))
                ->get()->map(fn ($e) => [
                    'key' => "udhari-{$e->id}", 'source' => 'udhari', 'id' => $e->id, 'direction' => $e->type === 'gave' ? 'out' : 'in',
                    'kind' => 'udhari', 'date' => $e->entry_date->toDateString(), 'title' => $e->person->name,
                    'detail' => ($e->type === 'gave' ? 'Udhari given' : 'Udhari received').($e->notes ? ", {$e->notes}" : ''),
                    'amount' => (float) $e->amount, 'mode' => $e->payment_mode, 'person_id' => $e->person_id, 'at' => $e->created_at,
                ]));
        }
        if ($search) {
            $rows = $rows->filter(fn ($r) => str_contains(mb_strtolower($r['title'].' '.$r['detail']), mb_strtolower($search)));
        }

        return $rows->sortBy([['date', 'desc'], ['at', 'desc']])->map(function ($r) {
            unset($r['at']);

            return $r;
        })->values();
    }

    /** @return array<string,float> */
    public function totals(Carbon $from, Carbon $to): array
    {
        $range = [$from->toDateString(), $to->toDateString()];
        $sum = fn ($q, $col) => (float) $this->between($q, $col, $range)->sum('amount');

        $clients = $sum(Payment::paid(), 'paid_at');
        $other = $sum(Transaction::where('type', 'in'), 'paid_on');
        $expense = $sum(Transaction::where('type', 'out'), 'paid_on');
        $gave = $sum(UdhariEntry::where('type', 'gave'), 'entry_date');
        $got = $sum(UdhariEntry::where('type', 'got'), 'entry_date');

        return [
            'clients' => $clients, 'other_income' => $other, 'expense' => $expense,
            'udhari_gave' => $gave, 'udhari_got' => $got,
            'in' => round($clients + $other + $got, 2), 'out' => round($expense + $gave, 2),
            'profit' => round($clients + $other - $expense, 2),
        ];
    }

    /** @return array<int,array{key:string,label:string,income:float,expense:float,profit:float}> oldest first */
    public function byMonth(Carbon $from, Carbon $to): array
    {
        $range = [$from->toDateString(), $to->toDateString()];
        $months = [];
        $add = function (Collection $rows, string $date, string $side) use (&$months) {
            foreach ($rows as $r) {
                $k = $r->$date->format('Y-m');
                $months[$k] ??= ['income' => 0.0, 'expense' => 0.0];
                $months[$k][$side] += (float) $r->amount;
            }
        };
        $add($this->between(Payment::paid(), 'paid_at', $range)->get(['paid_at', 'amount']), 'paid_at', 'income');
        $add($this->between(Transaction::where('type', 'in'), 'paid_on', $range)->get(['paid_on', 'amount']), 'paid_on', 'income');
        $add($this->between(Transaction::where('type', 'out'), 'paid_on', $range)->get(['paid_on', 'amount']), 'paid_on', 'expense');
        ksort($months);

        return collect($months)->map(fn ($m, $k) => [
            'key' => $k, 'label' => Carbon::createFromFormat('!Y-m', $k)->format('M Y'),
            'income' => round($m['income'], 2), 'expense' => round($m['expense'], 2), 'profit' => round($m['income'] - $m['expense'], 2),
        ])->values()->all();
    }

    /**
     * Cash and bank balance now: the last count plus everything recorded since. Null until the owner has counted once.
     * Entries dated before the count (or recorded before it on the same day) were already part of it.
     *
     * @return array{cash:float,bank:float,total:float,counted_on:string}|null
     */
    public function balance(): ?array
    {
        $count = CashBalance::latest('id')->first();
        if (! $count) {
            return null;
        }

        $day = $count->counted_on->toDateString();
        $since = fn ($q, $col, $stamp) => $q->where(fn ($w) => $w->whereDate($col, '>', $day)
            ->orWhere(fn ($s) => $s->whereDate($col, $day)->where($stamp, '>', $count->created_at)));

        $pots = ['cash' => $count->cash, 'bank' => $count->bank];
        $move = function ($rows, int $sign) use (&$pots) {
            foreach ($rows->groupBy(fn ($r) => $r->payment_mode === 'cash' ? 'cash' : 'bank') as $pot => $g) {
                $pots[$pot] += $sign * (float) $g->sum('amount');
            }
        };
        // A confirmed payment is never edited again, so updated_at is when it was recorded.
        $move($since(Payment::paid(), 'paid_at', 'updated_at')->get(['amount', 'payment_mode']), 1);
        $move($since(Transaction::where('type', 'in'), 'paid_on', 'recorded_at')->get(['amount', 'payment_mode']), 1);
        $move($since(Transaction::where('type', 'out'), 'paid_on', 'recorded_at')->get(['amount', 'payment_mode']), -1);
        $move($since(UdhariEntry::where('type', 'got'), 'entry_date', 'created_at')->get(['amount', 'payment_mode']), 1);
        $move($since(UdhariEntry::where('type', 'gave'), 'entry_date', 'created_at')->get(['amount', 'payment_mode']), -1);

        return [
            'cash' => round($pots['cash'], 2), 'bank' => round($pots['bank'], 2),
            'total' => round($pots['cash'] + $pots['bank'], 2), 'counted_on' => $day,
        ];
    }

    /** Bills you still have to pay: overdue, and due in the next 30 days. */
    public function bills(): array
    {
        $due = Transaction::unpaid()->where('type', 'out')->whereDate('due_on', '<=', today()->addDays(30))->get();
        $late = $due->filter(fn ($t) => $t->display_status === 'overdue');

        return [
            'total' => (float) $due->sum('amount'), 'count' => $due->count(),
            'overdue_total' => (float) $late->sum('amount'), 'overdue_count' => $late->count(),
        ];
    }

    /** @return array{to_get:float,to_give:float,get_count:int,give_count:int} */
    public function udhari(): array
    {
        $balances = UdhariPerson::withBalance()->get()->map->balance();

        return [
            'to_get' => (float) $balances->filter(fn ($b) => $b > 0)->sum(), 'get_count' => $balances->filter(fn ($b) => $b > 0)->count(),
            'to_give' => (float) -$balances->filter(fn ($b) => $b < 0)->sum(), 'give_count' => $balances->filter(fn ($b) => $b < 0)->count(),
        ];
    }

    private function between($q, string $col, array $range)
    {
        return $q->whereDate($col, '>=', $range[0])->whereDate($col, '<=', $range[1]);
    }
}
