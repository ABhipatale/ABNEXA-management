<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NotificationLog;
use App\Models\Payment;
use App\Models\PaymentReminder;
use App\Services\ReminderService;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function __construct(private ReminderService $reminders) {}

    public function index()
    {
        $with = ['payment.client:id,name,business_name', 'payment.subscription:id,title,billing_frequency'];
        $live = fn ($q) => $q->whereHas('payment', fn ($p) => $p->where('status', 'pending'));

        return [
            'today' => PaymentReminder::with($with)->tap($live)->whereDate('remind_on', today())->where('status', '!=', 'completed')->orderBy('id')->get(),
            'upcoming' => PaymentReminder::with($with)->tap($live)->whereDate('remind_on', '>', today())->whereIn('status', ['pending', 'disabled'])->orderBy('remind_on')->limit(50)->get(),
            'overdue' => Payment::overdue()->with('client:id,name,business_name', 'subscription:id,title,billing_frequency')
                ->withMax(['reminders as last_reminded_at' => fn ($q) => $q->where('status', 'sent')], 'sent_at')
                ->orderBy('due_date')->get(),
            'received' => NotificationLog::where('type', 'payment_received')->latest('sent_at')->latest('id')->limit(20)->get(),
            'expiry' => NotificationLog::where('type', 'service_expiry')->latest('sent_at')->limit(20)->get(),
            'weekly' => NotificationLog::where('type', 'weekly_summary')->latest('sent_at')->limit(12)->get(),
            'monthly' => NotificationLog::where('type', 'monthly_summary')->latest('sent_at')->limit(12)->get(),
            'unread' => NotificationLog::where('is_read', false)->whereIn('type', ['payment_received', 'service_expiry', 'overdue_reminder', 'payment_reminder'])->count(),
        ];
    }

    /** Full delivery history (every reminder / summary / notice that was sent). */
    public function history(Request $request)
    {
        $q = NotificationLog::query();
        if ($t = $request->query('type')) {
            $q->where('type', $t);
        }

        return $q->latest('sent_at')->latest('id')->paginate(30);
    }

    public function readAll()
    {
        NotificationLog::where('is_read', false)->update(['is_read' => true]);

        return response()->noContent();
    }

    public function updateReminder(Request $request, PaymentReminder $reminder)
    {
        $data = $request->validate([
            'action' => 'nullable|in:complete,disable,enable',
            'remind_on' => 'nullable|date|after_or_equal:today',
        ]);

        if (! empty($data['remind_on'])) {
            $reminder->update(['remind_on' => $data['remind_on'], 'status' => 'pending']);
        }
        match ($data['action'] ?? null) {
            'complete' => $reminder->update(['status' => 'completed']),
            'disable' => $reminder->update(['status' => 'disabled']),
            'enable' => $reminder->update(['status' => 'pending']),
            default => null,
        };

        return $reminder->fresh();
    }

    public function resend(PaymentReminder $reminder)
    {
        abort_unless($reminder->payment()->value('status') === 'pending', 422, 'Payment is no longer pending.');

        return $this->reminders->send($reminder);
    }
}
