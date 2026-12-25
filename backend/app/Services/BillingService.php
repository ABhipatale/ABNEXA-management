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
    private function addMonths(Carbon $from, int $months, ?int $anchorDay): Carbon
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

    /** Create the payment (and its reminder schedule) for a due date, once. */
    public function createPayment(Subscription $s, Carbon $due): Payment
    {
        // Match only the cycle's main row: part-payments and balances share its due date.
        $payment = Payment::firstOrCreate(
            ['subscription_id' => $s->id, 'due_date' => $due->toDateString(), 'balance_of_id' => null, 'is_partial' => false],
            [
                'client_id' => $s->client_id,
                'amount' => $s->amount,
                'status' => 'pending',
                'period_label' => $this->periodLabel($s, $due),
            ]
        );

        if ($payment->wasRecentlyCreated) {
            $this->reminders->schedule($payment);
        }

        return $payment;
    }

    /**
     * Make sure an active subscription always has its next pending payment.
     * Used when a subscription is created/edited and by the daily scheduler.
     */
    public function ensureNextPayment(Subscription $s): ?Payment
    {
        if ($s->status !== 'active') {
            return null;
        }
        if ($s->payments()->where('status', 'pending')->exists()) {
            return null;
        }
        if ($s->hasMilestones()) {
            return $s->payments()->where('status', '!=', 'cancelled')->exists() ? null : $this->createMilestonePayments($s);
        }
        if (! $s->isRecurring() && $s->payments()->where('status', 'paid')->exists()) {
            return null;
        }

        $due = $s->next_due_date ?? $s->start_date;
        if ($s->end_date && $due->gt($s->end_date)) {
            return null;
        }

        $s->update(['next_due_date' => $due]);

        return $this->createPayment($s, $due);
    }

    /**
     * Project instalments: one pending payment per milestone (e.g. Advance 40%, Delivery 40%, Go-live 20%).
     * Returns the first one.
     */
    public function createMilestonePayments(Subscription $s): ?Payment
    {
        $first = null;
        foreach ($s->milestones as $m) {
            $p = Payment::create([
                'subscription_id' => $s->id,
                'client_id' => $s->client_id,
                'amount' => round((float) $m['amount'], 2),
                'due_date' => $m['due_date'],
                'period_label' => $m['label'],
                'status' => 'pending',
            ]);
            $this->reminders->schedule($p);
            if (! $first || $p->due_date->lt($first->due_date)) {
                $first = $p;
            }
        }
        $s->update(['next_due_date' => $first?->due_date?->toDateString()]);

        return $first;
    }

    /** Sync a pending payment's amount/date after the subscription was edited. */
    public function syncPendingPayment(Subscription $s): void
    {
        $pending = $s->payments()->where('status', 'pending')->orderBy('due_date')->first();
        // A balance row carries what is still owed after a part-payment: never reset it to the plan amount.
        if (! $pending || ! $s->next_due_date || $pending->balance_of_id || $s->hasMilestones()) {
            return;
        }

        $dateChanged = ! $pending->due_date->isSameDay($s->next_due_date);
        $pending->update([
            'amount' => $s->amount,
            'due_date' => $s->next_due_date->toDateString(),
            'period_label' => $this->periodLabel($s, $s->next_due_date),
        ]);

        if ($dateChanged) {
            $this->reminders->schedule($pending);
        }
    }

    /**
     * Confirm a payment. Never called automatically: only from an explicit user action.
     *
     * Partial payment: when `partial` is set and the amount received is less than the amount due,
     * the received money is confirmed as its own paid row (with its receipt) and the remainder is
     * kept as a new pending "balance" row for the same due date, which keeps its reminders. The
     * next billing cycle starts only once the balance is fully paid (or waived).
     * Without `partial`, a smaller amount settles the payment in full (the rest is waived).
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
                $this->advanceCycle($payment, $sub);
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
     * A pending balance is deleted: the customer will not pay the rest. Close the cycle the way a
     * full payment would, so the subscription moves on to its next due date.
     */
    public function waiveBalance(Payment $balance): void
    {
        DB::transaction(function () use ($balance) {
            $this->reminders->completeFor($balance);
            $balance->delete();
            $sub = $balance->subscription()->first();
            if ($sub && (! $sub->isRecurring() || ! $sub->payments()->where('status', 'pending')->exists())) {
                $this->advanceCycle($balance, $sub);
            }
        });
    }

    /** The cycle for $payment's due date is settled: set the next due date and create its payment. */
    private function advanceCycle(Payment $payment, Subscription $sub): void
    {
        if (! $sub->isRecurring()) {
            // One-time job: done once nothing is left to pay (instalments may still be open).
            $open = $sub->payments()->where('status', 'pending')->min('due_date');
            $sub->update(['next_due_date' => $open, 'status' => $open ? $sub->status : 'completed']);

            return;
        }

        $next = $this->nextDueDate($sub, $payment->due_date);

        if ($next && (! $sub->end_date || $next->lte($sub->end_date))) {
            $sub->update(['next_due_date' => $next->toDateString()]);
            if ($sub->status === 'active') {
                $this->createPayment($sub, $next);
            }
        } else {
            $sub->update([
                'next_due_date' => null,
                'status' => $sub->isRecurring() ? $sub->status : 'completed',
            ]);
        }
    }
}
