<?php

namespace App\Services;

use App\Models\Subscription;
use App\Models\Transaction;
use Illuminate\Support\Facades\Cache;

/** Keeps the books current: expires finished services, bills every due cycle and rolls repeating expenses forward. */
class BooksService
{
    public function __construct(private BillingService $billing) {}

    /** Safe to run as often as you like. Returns the number of client bills created. */
    public function bringUpToDate(): int
    {
        $created = 0;

        // One run at a time, whether it comes from cron or from the first visit of the day.
        Cache::lock('abnexa-books', 120)->get(function () use (&$created) {
            // Bill first: a cycle that came due before the end date is still owed.
            Subscription::where('status', 'active')->get()->each(function ($s) use (&$created) {
                $created += $this->billing->ensureNextPayment($s);
            });
            Subscription::where('status', 'active')->whereNotNull('end_date')->whereDate('end_date', '<', today())
                ->update(['status' => 'expired']);

            Transaction::where('repeats', '!=', 'none')->where('rolled', false)
                ->where(fn ($q) => $q->whereDate('due_on', '<=', today())->orWhereNotNull('paid_on'))->get()
                ->each(fn ($t) => $this->rollForward($t));
        });

        return $created;
    }

    /**
     * Create the next bill of a repeating expense once this one is paid or has come due, so exactly one is always ahead.
     * With $skipPast (when the owner enters an old expense) months already behind us are not turned into bills.
     */
    public function rollForward(Transaction $t, bool $skipPast = false): void
    {
        while ($t->repeats !== 'none' && ! $t->rolled && $t->due_on && ($t->paid_on || $t->due_on->lte(today()))) {
            $next = $t->due_on;
            do {
                $next = $t->repeats === 'yearly'
                    ? $next->copy()->addYearNoOverflow()
                    : $this->billing->addMonths($next, 1, $t->anchor_day);
            } while ($skipPast && $next->lt(today()));

            // Claim the row first: only one caller can flip it, so the next bill is never created twice.
            if (! Transaction::whereKey($t->id)->where('rolled', false)->update(['rolled' => true])) {
                return;
            }
            $t = Transaction::create([
                ...$t->only(['type', 'amount', 'title', 'category', 'party', 'client_id', 'repeats', 'anchor_day', 'notes']),
                'due_on' => $next->toDateString(),
            ])->refresh();
        }
    }
}
