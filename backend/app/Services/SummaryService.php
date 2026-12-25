<?php

namespace App\Services;

use App\Models\NotificationLog;
use App\Models\NotificationSetting;
use App\Models\Subscription;

/** Sends the owner's weekly/monthly summaries and service-expiry notices (each at most once per period). */
class SummaryService
{
    public function __construct(private StatsService $stats, private SmsGateway $gateway) {}

    public function sendScheduled(bool $ignoreTime = false): array
    {
        $settings = NotificationSetting::current();
        $sent = [];
        if (! $settings->owner_mobile || (! $ignoreTime && now()->format('H:i') < $settings->notify_time)) {
            return $sent;
        }

        if ($settings->daily_enabled && ($daily = $this->stats->dailySummary()) && $this->send($daily, 'daily_summary', $settings)) {
            $sent[] = 'daily';
        }
        if ($settings->weekly_enabled && now()->isMonday() && $this->send($this->stats->weeklySummary(), 'weekly_summary', $settings)) {
            $sent[] = 'weekly';
        }
        if ($settings->monthly_enabled && now()->day === 1 && $this->send($this->stats->monthlySummary(), 'monthly_summary', $settings)) {
            $sent[] = 'monthly';
        }

        return $sent;
    }

    /** Deliver a summary unless this period's one was already sent. $force bypasses the check (manual "send now"). */
    public function send(array $summary, string $type, NotificationSetting $settings, bool $force = false): bool
    {
        $key = $force ? $summary['key'].'-manual-'.now()->timestamp : $summary['key'];
        if (! $force && NotificationLog::where('type', $type)->where('period_key', $key)->where('status', '!=', 'failed')->exists()) {
            return false;
        }

        $result = $this->gateway->send((string) $settings->owner_mobile, $summary['message']);

        NotificationLog::create([
            'type' => $type, 'title' => $summary['title'], 'message' => $summary['message'],
            'channel' => 'sms', 'recipient' => $settings->owner_mobile,
            'status' => $result['status'], 'period_key' => $key, 'sent_at' => now(),
        ]);

        return $result['status'] !== 'failed';
    }

    /** In-app notice when an active service is about to end (30 / 7 days out). */
    public function expiryNotices(): int
    {
        $n = 0;
        Subscription::with('client')->where('status', 'active')->whereNotNull('end_date')
            ->whereBetween('end_date', [today()->toDateString(), today()->addDays(30)->toDateString()])
            ->get()->each(function (Subscription $s) use (&$n) {
                $bucket = today()->diffInDays($s->end_date) <= 7 ? '7d' : '30d';
                $key = "expiry-{$s->id}-{$s->end_date->toDateString()}-{$bucket}";
                if (NotificationLog::where('type', 'service_expiry')->where('period_key', $key)->exists()) {
                    return;
                }
                NotificationLog::create([
                    'type' => 'service_expiry', 'title' => 'Service expiring: '.$s->title,
                    'message' => "{$s->client->display_name}'s {$s->title} ends on {$s->end_date->format('d F Y')}.",
                    'channel' => 'system', 'period_key' => $key,
                    'meta' => ['subscription_id' => $s->id, 'client_id' => $s->client_id],
                ]);
                $n++;
            });

        return $n;
    }
}
