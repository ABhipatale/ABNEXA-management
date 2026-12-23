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
        $payment = Payment::firstOrCreate(
            ['subscription_id' => $s->id, 'due_date' => $due->toDateString()],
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

    /** Sync a pending payment's amount/date after the subscription was edited. */
    public function syncPendingPayment(Subscription $s): void
    {
        $pending = $s->payments()->where('status', 'pending')->orderBy('due_date')->first();
        if (! $pending || ! $s->next_due_date) {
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
     * @param  array{paid_at?:string,payment_method:string,payment_mode:string,reference?:?string,amount?:mixed,notes?:?string}  $data
     */
    public function markPaid(Payment $payment, array $data): Payment
    {
        abort_if($payment->status === 'paid', 422, 'This payment is already marked as paid.');
        abort_if($payment->status === 'cancelled', 422, 'A cancelled payment cannot be paid.');

        return DB::transaction(function () use ($payment, $data) {
            $payment->update([
                'status' => 'paid',
                'paid_at' => $data['paid_at'] ?? today()->toDateString(),
                'payment_method' => $data['payment_method'],
                'payment_mode' => $data['payment_mode'],
                'reference' => $data['reference'] ?? null,
                'notes' => $data['notes'] ?? $payment->notes,
                'amount' => $data['amount'] ?? $payment->amount,
                'receipt_no' => sprintf('ABX-%s-%05d', now()->format('Y'), $payment->id),
            ]);

            $this->reminders->completeFor($payment);

            $sub = $payment->subscription()->with('client')->first();
            $next = $sub->isRecurring() ? $this->nextDueDate($sub, $payment->due_date) : null;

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

            NotificationLog::create([
                'type' => 'payment_received',
                'title' => 'Payment received',
                'message' => sprintf(
                    '₹%s received from %s for %s (%s, %s).',
                    number_format((float) $payment->amount, 2),
                    $sub->client->display_name,
                    $sub->title,
                    ucfirst($payment->payment_method),
                    str_replace('_', ' ', $payment->payment_mode)
                ),
                'channel' => 'system',
                'meta' => ['payment_id' => $payment->id, 'client_id' => $sub->client_id],
            ]);

            return $payment->fresh(['client', 'subscription']);
        });
    }
}
