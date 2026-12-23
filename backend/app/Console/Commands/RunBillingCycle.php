<?php

namespace App\Console\Commands;

use App\Models\Subscription;
use App\Services\BillingService;
use App\Services\ReminderService;
use App\Services\SummaryService;
use Illuminate\Console\Command;

class RunBillingCycle extends Command
{
    protected $signature = 'abnexa:run {--force-time : Ignore the preferred notification time}';

    protected $description = 'Generate recurring payments, send due reminders, owner summaries and expiry notices (run every minute via the scheduler)';

    public function handle(BillingService $billing, ReminderService $reminders, SummaryService $summaries): int
    {
        // 1. Expire finished services and make sure each active plan has its next pending payment.
        Subscription::where('status', 'active')->whereNotNull('end_date')->whereDate('end_date', '<', today())
            ->update(['status' => 'expired']);

        $generated = 0;
        Subscription::where('status', 'active')->get()->each(function ($s) use ($billing, &$generated) {
            if ($billing->ensureNextPayment($s)) {
                $generated++;
            }
        });

        // 2. Reminders, summaries, expiry notices.
        $sent = $reminders->sendDue((bool) $this->option('force-time'));
        $summary = $summaries->sendScheduled((bool) $this->option('force-time'));
        $expiry = $summaries->expiryNotices();

        $this->info("payments generated: {$generated} | reminders sent: {$sent} | summaries: ".(implode(',', $summary) ?: 'none')." | expiry notices: {$expiry}");

        return self::SUCCESS;
    }
}
