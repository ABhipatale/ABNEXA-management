<?php

namespace App\Console\Commands;

use App\Services\BooksService;
use App\Services\ReminderService;
use App\Services\SummaryService;
use Illuminate\Console\Command;

class RunBillingCycle extends Command
{
    protected $signature = 'abnexa:run {--force-time : Ignore the preferred notification time}';

    protected $description = 'Generate recurring payments, send due reminders, owner summaries and expiry notices (run every minute via the scheduler)';

    public function handle(BooksService $books, ReminderService $reminders, SummaryService $summaries): int
    {
        // 1. Bill every due cycle, expire finished services, roll repeating expenses forward.
        $generated = $books->bringUpToDate();

        // 2. Reminders, summaries, expiry notices.
        $sent = $reminders->sendDue((bool) $this->option('force-time'));
        $summary = $summaries->sendScheduled((bool) $this->option('force-time'));
        $expiry = $summaries->expiryNotices();

        $this->info("payments generated: {$generated} | reminders sent: {$sent} | summaries: ".(implode(',', $summary) ?: 'none')." | expiry notices: {$expiry}");

        return self::SUCCESS;
    }
}
