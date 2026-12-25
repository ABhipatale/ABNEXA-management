<?php

namespace App\Services;

use App\Models\NotificationLog;
use App\Models\Payment;
use App\Models\Subscription;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Recurring-billing rules: due-date maths, payment generation, and the "mark as paid" flow.
 */
class BillingService
{
    /** How early the next bill is created while an older one is still unpaid (yearly reminders start 8 days before). */
    private const LEAD_DAYS = 8;

    public function __construct(private ReminderService $reminders) {}

    /** The due date following $from for this subscription (null for one-time billing). */
    public function nextDueDate(Subscription $s, Carbon $from): ?Carbon
    {
        return match ($s->billing_frequency) {
            'monthly' => $this->addMonths($from, 1, $s->anchor_day),
            'quarterly' => $this->addMonths($from, 3, $s->anchor_day),
            'yearly' => $from->copy()->addYearNoOverflow(),
            'custom' => $from->copy()->addDays(max(1, (int) $s->custom_interval_days)),
            default => null,
        };
    }

    /** Add months while keeping the billing day (e.g. 31st -> 28th in Feb -> back to 31st). */
    public function addMonths(Carbon $from, int $months, ?int $anchorDay): Carbon
    {
        $target = $from->copy()->startOfMonth()->addMonthsNoOverflow($months);

        return $target->day(min($anchorDay ?: $from->day, $target->daysInMonth));
    }

    public function periodLabel(Subscription $s, Carbon $due): string
    {
        return match ($s->billing_frequency) {
            'monthly' => $due->format('F Y'),
            'quarterly' => 'Quarter ending '.$due->copy()->addMonths(2)->format('M Y'),
            'yearly' => 'Year '.$due->format('Y'),
            'one_time' => 'One-time payment',
            default => 'Due '.$due->format('d M Y'),
        };
    }

    /** Create the bill (and its reminder schedule) for a cycle's due date, once. */
    public function createPayment(Subscription $s, Carbon $due): Payment
    {
        return DB::transaction(function () use ($s, $due) {
            // Serialise bill creation per subscription, so the scheduler and a request can't both bill one cycle.
            Subscription::whereKey($s->id)->lockForUpdate()->first();

            // The cycle's main row only: balances of part-payments share its due date.
            $existing = $s->payments()->whereNull('balance_of_id')->whereDate('due_date', $due)->lockForUpdate()->first();
            if ($existing) {
                return $existing;
            }

            $payment = Payment::create([
                'subscription_id' => $s->id,
                'client_id' => $s->client_id,
                'amount' => $s->amount,
                'due_date' => $due->toDateString(),
                'status' => 'pending',
                'period_label' => $this->periodLabel($s, $due),
            ]);
            $this->reminders->schedule($payment);

            return $payment;
        });
    }

    /**
     * Bring an active subscription's bills up to date. Every cycle that has come due gets its own
     * bill, paid or not, so a client who skips three months owes three months. There is also always
     * one open bill: the upcoming one is created straight away when nothing else is pending, and
     * otherwise a few days before it is due (in time for its reminders).
     *
     * Runs when a subscription or payment changes, and daily. Returns the number of bills created.
     */
    public function ensureNextPayment(Subscription $s): int
    {
        if ($s->status !== 'active') {
            return 0;
        }

        $newest = $this->newestCycle($s);
        if ($s->hasMilestones()) {
            return $s->payments()->where('status', '!=', 'cancelled')->exists() ? 0 : $this->createMilestonePayments($s);
        }
        if (! $s->isRecurring()) {
            if ($newest) {
                return 0;
            }
            $due = $s->next_due_date ?? $s->start_date;
            $this->createPayment($s, $due);
            $s->update(['next_due_date' => $due->toDateString()]);

            return 1;
        }

        $created = 0;
        $cursor = $newest?->due_date;
        $open = $s->payments()->pending()->exists();
        $upcoming = $s->payments()->pending()->whereDate('due_date', '>', today())->exists();

        while (true) {
            $due = $cursor ? $this->nextDueDate($s, $cursor) : ($s->next_due_date ?? $s->start_date)->copy();
            // The owner picked a later date (e.g. while restarting a service): continue from there.
            if ($cursor && $s->next_due_date?->gt($due)) {
                $due = $s->next_due_date->copy();
            }
            if ($s->end_date && $due->gt($s->end_date)) {
                break;
            }
            if ($cursor && $s->resumed_on && $due->lt($s->resumed_on)) {
                $cursor = $due; // came due while the service was paused: not billed

                continue;
            }
            if ($open && ($upcoming || $due->gt(today()->addDays(self::LEAD_DAYS)))) {
                break;
            }

            $this->createPayment($s, $due);
            $created++;
            $open = true;
            $upcoming = $due->gt(today());
            $cursor = $due;
        }

        // next_due_date follows the newest bill; empty once the plan has run out and nothing is owed.
        $next = $open ? $this->newestCycle($s)?->due_date : null;
        if ($next?->toDateString() !== $s->next_due_date?->toDateString()) {
            $s->update(['next_due_date' => $next?->toDateString()]);
        }

        return $created;
    }

    /** Project instalments: one bill per milestone (e.g. advance, delivery, go-live). Returns how many were created. */
    private function createMilestonePayments(Subscription $s): int
    {
        return DB::transaction(function () use ($s) {
            Subscription::whereKey($s->id)->lockForUpdate()->first();
            if ($s->payments()->where('status', '!=', 'cancelled')->lockForUpdate()->exists()) {
                return 0;
            }
            foreach ($s->milestones as $m) {
                $this->reminders->schedule(Payment::create([
                    'subscription_id' => $s->id,
                    'client_id' => $s->client_id,
                    'amount' => round((float) $m['amount'], 2),
                    'due_date' => $m['due_date'],
                    'period_label' => $m['label'],
                    'status' => 'pending',
                ]));
            }
            $this->followOpenBill($s);

            return count($s->milestones);
        });
    }

    /** One-time work: next_due_date is the earliest bill still open. */
    public function followOpenBill(Subscription $s): void
    {
        $s->update(['next_due_date' => $s->payments()->pending()->orderBy('due_date')->first()?->due_date->toDateString()]);
    }

    /** The latest cycle's main bill, whatever its status. */
    public function newestCycle(Subscription $s): ?Payment
    {
        return $s->payments()->whereNull('balance_of_id')->orderByDesc('due_date')->orderByDesc('id')->first();
    }

    /** The plan's price or due date was edited: apply it to the newest bill. Older unpaid bills keep their own amount. */
    public function syncPendingPayment(Subscription $s): void
    {
        if ($s->hasMilestones()) {
            return; // every instalment keeps its own amount and date
        }
        $newest = $this->newestCycle($s);
        if (! $newest || $newest->status !== 'pending' || ! $s->next_due_date) {
            return;
        }

        $dateChanged = ! $newest->due_date->isSameDay($s->next_due_date);
        $newest->update([
            'amount' => $s->amount,
            'due_date' => $s->next_due_date->toDateString(),
            'period_label' => $this->periodLabel($s, $s->next_due_date),
        ]);

        if ($dateChanged) {
            $this->reminders->schedule($newest);
        }
    }

    /**
     * Confirm a payment. Never called automatically: only from an explicit user action.
     *
     * Partial payment: when `partial` is set and the amount received is less than the amount due,
     * the received money is confirmed as its own paid row (with its receipt) and the remainder is
     * kept as a new pending "balance" row for the same due date, which keeps its reminders.
     * Without `partial`, a smaller amount settles the payment in full and the rest is recorded as waived.
     *
     * @param  array{paid_at?:string,payment_method:string,payment_mode:string,reference?:?string,amount?:mixed,notes?:?string,partial?:bool}  $data
     */
    public function markPaid(Payment $payment, array $data): Payment
    {
        abort_if($payment->status === 'paid', 422, 'This payment is already marked as paid.');
        abort_if($payment->status === 'cancelled', 422, 'A cancelled payment cannot be paid.');

        return DB::transaction(function () use ($payment, $data) {
            $due = round((float) $payment->amount, 2);
            $received = round((float) ($data['amount'] ?? $due), 2);
            $balance = round($due - $received, 2);
            $keepBalance = ! empty($data['partial']) && $balance > 0;

            $payment->update([
                'status' => 'paid',
                'is_partial' => $keepBalance,
                'paid_at' => $data['paid_at'] ?? today()->toDateString(),
                'payment_method' => $data['payment_method'],
                'payment_mode' => $data['payment_mode'],
                'reference' => $data['reference'] ?? null,
                'notes' => $data['notes'] ?? $payment->notes,
                'amount' => $received,
                'waived_amount' => $keepBalance ? 0 : max(0, $balance),
                'receipt_no' => sprintf('ABX-%s-%05d', now()->format('Y'), $payment->id),
            ]);

            $this->reminders->completeFor($payment);
            $sub = $payment->subscription()->with('client')->first();

            if ($keepBalance) {
                $rest = Payment::create([
                    'subscription_id' => $payment->subscription_id,
                    'client_id' => $payment->client_id,
                    'amount' => $balance,
                    'due_date' => $payment->due_date->toDateString(),
                    'period_label' => $payment->period_label,
                    'status' => 'pending',
                    'balance_of_id' => $payment->id,
                ]);
                if ($sub->status === 'active') {
                    $this->reminders->schedule($rest);
                }
            } else {
                $this->afterSettled($sub);
            }

            NotificationLog::create([
                'type' => 'payment_received',
                'title' => $keepBalance ? 'Part payment received' : 'Payment received',
                'message' => sprintf(
                    '₹%s received from %s for %s (%s, %s).%s',
                    number_format($received, 2),
                    $sub->client->display_name,
                    $sub->title,
                    ucfirst($payment->payment_method),
                    str_replace('_', ' ', $payment->payment_mode),
                    $keepBalance ? sprintf(' Balance ₹%s still pending.', number_format($balance, 2)) : ''
                ),
                'channel' => 'system',
                'meta' => ['payment_id' => $payment->id, 'client_id' => $sub->client_id],
            ]);

            return $payment->fresh(['client', 'subscription']);
        });
    }

    /**
     * The owner will not collect this bill: keep it on record as cancelled (so it is not created
     * again) and let the plan move on. A waived balance also counts as money written off.
     */
    public function skip(Payment $payment): void
    {
        abort_unless($payment->status === 'pending', 422, 'Only pending payments can be skipped or waived.');

        DB::transaction(function () use ($payment) {
            $this->reminders->completeFor($payment);
            $payment->update([
                'status' => 'cancelled',
                'waived_amount' => $payment->balance_of_id ? $payment->amount : 0,
            ]);
            $this->afterSettled($payment->subscription()->first());
        });
    }

    /** A bill was settled or skipped: finish a one-time job, or make sure the next cycle is billed. */
    private function afterSettled(Subscription $sub): void
    {
        if ($sub->isRecurring()) {
            $this->ensureNextPayment($sub);
        } elseif ($sub->payments()->pending()->exists()) {
            $this->followOpenBill($sub); // other instalments are still open
        } elseif ($sub->status === 'active') {
            $sub->update([
                'next_due_date' => null,
                'status' => $sub->payments()->paid()->exists() ? 'completed' : 'cancelled',
            ]);
        }
    }
}
