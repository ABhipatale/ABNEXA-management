<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Services\BillingService;
use App\Services\ReminderService;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function __construct(private BillingService $billing, private ReminderService $reminders) {}

    public function index(Request $request)
    {
        $q = Payment::with('client:id,name,business_name,mobile', 'subscription:id,title,billing_frequency,service_id');

        match ($request->query('status')) {
            'pending' => $q->pending()->whereDate('due_date', '>=', today()),
            'overdue' => $q->overdue(),
            'open' => $q->pending(),
            'paid' => $q->paid(),
            'cancelled' => $q->where('status', 'cancelled'),
            default => null,
        };
        foreach (['client_id', 'subscription_id', 'payment_method', 'payment_mode'] as $f) {
            if ($v = $request->query($f)) {
                $q->where($f, $v);
            }
        }
        if ($f = $request->query('frequency')) {
            $q->whereHas('subscription', fn ($s) => $s->where('billing_frequency', $f));
        }
        if ($from = $request->query('from')) {
            $q->whereDate('due_date', '>=', $from);
        }
        if ($to = $request->query('to')) {
            $q->whereDate('due_date', '<=', $to);
        }
        if ($s = $request->query('search')) {
            $q->where(fn ($w) => $w->where('receipt_no', 'like', "%$s%")
                ->orWhereHas('client', fn ($c) => $c->where('name', 'like', "%$s%")->orWhere('business_name', 'like', "%$s%"))
                ->orWhereHas('subscription', fn ($c) => $c->where('title', 'like', "%$s%")));
        }

        $paidView = $request->query('status') === 'paid';
        $q->orderBy($paidView ? 'paid_at' : 'due_date', $paidView ? 'desc' : ($request->query('order', 'asc')))->orderBy('id');

        return $q->paginate(min((int) $request->query('per_page', 25), 500));
    }

    public function show(Payment $payment)
    {
        return $payment->load('client', 'subscription.service', 'reminders', 'balanceOf');
    }

    /** Adjust a pending payment (amount / due date / notes). */
    public function update(Request $request, Payment $payment)
    {
        abort_unless($payment->status === 'pending', 422, 'Only pending payments can be edited.');
        $data = $request->validate([
            'amount' => 'required|numeric|min:0|max:99999999',
            'due_date' => 'required|date',
            'notes' => 'nullable|string|max:2000',
        ]);
        $dateChanged = $payment->due_date->toDateString() !== date('Y-m-d', strtotime($data['due_date']));
        $payment->update($data);
        if ($dateChanged) {
            $this->reminders->schedule($payment);
            // The plan's next due date follows its newest bill only, not an older one being postponed.
            if ($payment->subscription->hasMilestones()) {
                $this->billing->followOpenBill($payment->subscription);
            } elseif ($this->billing->newestCycle($payment->subscription)?->is($payment)) {
                $payment->subscription->update(['next_due_date' => $data['due_date']]);
            }
        }

        return $payment->fresh(['client', 'subscription']);
    }

    /** Explicit confirmation that money was received. Payments are never auto-marked as paid. */
    public function pay(Request $request, Payment $payment)
    {
        $data = $request->validate([
            'paid_at' => 'required|date|before_or_equal:today',
            'payment_method' => 'required|in:online,offline',
            'payment_mode' => 'required|in:cash,upi,bank_transfer,other',
            'amount' => 'nullable|numeric|min:0.01|max:99999999',
            'reference' => 'nullable|string|max:120',
            'notes' => 'nullable|string|max:2000',
            'partial' => 'nullable|boolean',
        ]);
        if (! empty($data['partial'])) {
            $request->validate(
                ['amount' => 'required|numeric|lt:'.(float) $payment->amount],
                ['amount.lt' => 'For a partial payment, enter less than the amount due (₹'.number_format((float) $payment->amount, 2).').']
            );
        }

        return $this->billing->markPaid($payment, array_filter($data, fn ($v) => $v !== null));
    }

    public function receipt(Payment $payment)
    {
        abort_unless($payment->status === 'paid', 422, 'A receipt exists only for confirmed payments.');

        // Part-payments: show what has been paid so far for this due date and what is still owed.
        $cycle = Payment::where('subscription_id', $payment->subscription_id)
            ->whereDate('due_date', $payment->due_date)->where('period_label', $payment->period_label)->where('status', '!=', 'cancelled')->get();
        $installments = $cycle->where('status', 'paid')->count();

        return [
            'payment' => $payment->load('client', 'subscription.service'),
            'cycle' => $installments > 1 || $payment->is_partial ? [
                'paid_total' => (float) $cycle->where('status', 'paid')->sum('amount'),
                'balance_due' => (float) $cycle->where('status', 'pending')->sum('amount'),
                'installments' => $installments,
            ] : null,
            'issuer' => ['name' => config('app.business_name'), 'owner' => $payment->subscription ? \App\Models\User::orderBy('id')->value('name') : null],
        ];
    }

    /** Manually send a reminder for this payment right now. */
    public function remind(Payment $payment)
    {
        abort_unless($payment->status === 'pending', 422, 'Payment is not pending.');
        $reminder = $payment->reminders()->create(['stage' => 'manual', 'remind_on' => today()->toDateString()]);

        return $this->reminders->send($reminder);
    }

    /** Skip a bill, or waive the balance of a part-payment. It stays on record as cancelled. */
    public function destroy(Payment $payment)
    {
        abort_if($payment->status === 'paid', 422, 'Confirmed payments cannot be deleted.');
        $this->billing->skip($payment);

        return response()->noContent();
    }
}
