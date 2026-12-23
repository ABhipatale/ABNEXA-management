<?php

namespace App\Services;

use App\Models\NotificationLog;
use App\Models\NotificationSetting;
use App\Models\Payment;
use App\Models\PaymentReminder;
use App\Models\ReminderLog;
use Carbon\Carbon;

/**
 * Builds the reminder schedule for each payment and delivers due reminders to the owner's mobile.
 *
 *  - Monthly / quarterly / custom / one-time : 3 days before, on the due date, then overdue.
 *  - Yearly                                  : 8 days before, 3 days before, on the due date, then overdue.
 *  - Reminders stop as soon as the payment is confirmed as paid.
 */
class ReminderService
{
    public function __construct(private SmsGateway $gateway) {}

    /** (Re)create the upcoming reminder rows for a pending payment. */
    public function schedule(Payment $payment): void
    {
        $settings = NotificationSetting::current();
        $payment->loadMissing('subscription');

        $offsets = $payment->subscription->billing_frequency === 'yearly'
            ? ($settings->yearly_offsets ?: [8, 3, 0])
            : ($settings->short_offsets ?: [3, 0]);

        $payment->reminders()->whereIn('status', ['pending', 'disabled'])->where('stage', '!=', 'overdue')->delete();

        foreach (array_unique($offsets) as $days) {
            $on = $payment->due_date->copy()->subDays((int) $days);
            if ($on->lt(today())) {
                continue; // already in the past, nothing to remind about
            }
            $payment->reminders()->create([
                'stage' => $days === 0 ? 'due' : "before_{$days}",
                'remind_on' => $on->toDateString(),
            ]);
        }
    }

    /** Payment confirmed: stop every outstanding reminder. */
    public function completeFor(Payment $payment): void
    {
        $payment->reminders()->whereIn('status', ['pending'])->update(['status' => 'completed']);
    }

    /** Create overdue reminders (repeating every N days) for unpaid, past-due payments. */
    public function scheduleOverdue(): int
    {
        $settings = NotificationSetting::current();
        $repeat = max(1, (int) $settings->overdue_repeat_days);
        $created = 0;

        Payment::overdue()->whereHas('subscription', fn ($q) => $q->where('status', 'active'))->get()->each(function (Payment $p) use ($repeat, &$created) {
            $overdue = $p->reminders()->where('stage', 'overdue');
            if ((clone $overdue)->where('status', 'pending')->exists()) {
                return;
            }
            $last = (clone $overdue)->where('status', 'sent')->max('remind_on');
            if ($last && Carbon::parse($last)->addDays($repeat)->gt(today())) {
                return;
            }
            $p->reminders()->create(['stage' => 'overdue', 'remind_on' => today()->toDateString()]);
            $created++;
        });

        return $created;
    }

    /** Deliver every reminder that is due today (or was missed). Returns the number sent. */
    public function sendDue(bool $ignoreTime = false): int
    {
        $settings = NotificationSetting::current();
        if (! $settings->reminders_enabled || ! $settings->owner_mobile) {
            return 0;
        }
        if (! $ignoreTime && now()->format('H:i') < $settings->notify_time) {
            return 0;
        }

        $this->scheduleOverdue();

        $sent = 0;
        PaymentReminder::with('payment.client', 'payment.subscription')
            ->where('status', 'pending')
            ->whereDate('remind_on', '<=', today())
            ->get()
            ->each(function (PaymentReminder $r) use (&$sent) {
                if ($r->payment->status !== 'pending') {
                    $r->update(['status' => 'completed']);

                    return;
                }
                if ($r->payment->subscription->status !== 'active') {
                    return; // paused services stay quiet
                }
                $this->send($r);
                $sent++;
            });

        return $sent;
    }

    /** Send (or re-send) one reminder and record it in the reminder + notification logs. */
    public function send(PaymentReminder $reminder): ReminderLog
    {
        $settings = NotificationSetting::current();
        $payment = $reminder->payment()->with('client', 'subscription')->first();
        $message = $this->render($payment, $settings);
        $overdue = $payment->due_date->lt(today());

        $result = $this->gateway->send($settings->channel, (string) $settings->owner_mobile, $message);

        $log = ReminderLog::create([
            'payment_reminder_id' => $reminder->id,
            'payment_id' => $payment->id,
            'channel' => $settings->channel,
            'recipient' => (string) $settings->owner_mobile,
            'message' => $message,
            'status' => $result['status'],
            'response' => $result['response'],
            'sent_at' => now(),
        ]);

        NotificationLog::create([
            'type' => $overdue ? 'overdue_reminder' : 'payment_reminder',
            'title' => ($overdue ? 'Overdue: ' : 'Reminder: ').$payment->client->display_name,
            'message' => $message,
            'channel' => $settings->channel,
            'recipient' => $settings->owner_mobile,
            'status' => $result['status'],
            'meta' => ['payment_id' => $payment->id, 'client_id' => $payment->client_id, 'reminder_id' => $reminder->id],
            'sent_at' => now(),
        ]);

        // A failed delivery stays pending so the next scheduler run retries it.
        if ($result['status'] !== 'failed') {
            $reminder->update(['status' => 'sent', 'sent_at' => now(), 'send_count' => $reminder->send_count + 1]);
        }

        return $log;
    }

    /** Fill the template that matches this payment's state. */
    public function render(Payment $payment, NotificationSetting $settings): string
    {
        $sub = $payment->subscription;
        $overdue = $payment->status === 'pending' && $payment->due_date->lt(today());
        $key = $overdue ? 'overdue' : ($sub->billing_frequency === 'yearly' ? 'yearly' : 'monthly');

        return strtr($settings->template($key), [
            '{owner_name}' => $this->ownerFirstName(),
            '{client_name}' => $payment->client->display_name,
            '{business_name}' => (string) $payment->client->business_name,
            '{service}' => $sub->title,
            '{amount}' => number_format((float) $payment->amount, (float) $payment->amount == floor((float) $payment->amount) ? 0 : 2),
            '{due_date}' => $payment->due_date->format('d F Y'),
            '{frequency}' => str_replace('_', '-', $sub->billing_frequency),
            '{status}' => $overdue ? 'Overdue' : 'Pending',
            '{days_overdue}' => (string) max(0, (int) $payment->due_date->diffInDays(today(), false)),
        ]);
    }

    private function ownerFirstName(): string
    {
        $name = \App\Models\User::query()->orderBy('id')->value('name') ?? 'there';

        return explode(' ', trim($name))[0];
    }
}
