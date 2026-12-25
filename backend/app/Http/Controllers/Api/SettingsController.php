<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NotificationSetting;
use App\Services\SmsGateway;
use App\Services\StatsService;
use App\Services\SummaryService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;

class SettingsController extends Controller
{
    public function show()
    {
        return $this->payload(NotificationSetting::current());
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'owner_mobile' => ['required', 'string', 'max:20', 'regex:/^[0-9+\-\s]{7,20}$/'],
            'notify_time' => ['required', 'regex:/^([01]\d|2[0-3]):[0-5]\d$/'],
            'reminders_enabled' => 'boolean',
            'daily_enabled' => 'boolean',
            'weekly_enabled' => 'boolean',
            'monthly_enabled' => 'boolean',
            'short_offsets' => 'required|array|min:1',
            'short_offsets.*' => 'integer|min:0|max:60',
            'yearly_offsets' => 'required|array|min:1',
            'yearly_offsets.*' => 'integer|min:0|max:90',
            'overdue_repeat_days' => 'required|integer|min:1|max:30',
            'templates' => 'required|array',
            'templates.monthly' => 'required|string|max:600',
            'templates.yearly' => 'required|string|max:600',
            'templates.overdue' => 'required|string|max:600',
        ]);
        $data['short_offsets'] = collect($data['short_offsets'])->unique()->sortDesc()->values()->all();
        $data['yearly_offsets'] = collect($data['yearly_offsets'])->unique()->sortDesc()->values()->all();

        $s = NotificationSetting::current();
        $s->update($data);

        return $this->payload($s);
    }

    public function test(SmsGateway $gateway)
    {
        $s = NotificationSetting::current();
        abort_unless($s->owner_mobile, 422, 'Save your mobile number first.');

        return $gateway->send($s->owner_mobile, 'Abnexa ServiceHub: test message. Your reminders are set up correctly.');
    }

    public function sendSummary(Request $request, StatsService $stats, SummaryService $summaries)
    {
        $type = $request->validate(['type' => 'required|in:daily,weekly,monthly'])['type'];
        $s = NotificationSetting::current();
        abort_unless($s->owner_mobile, 422, 'Save your mobile number first.');

        $summary = match ($type) {
            'daily' => $stats->dailySummary(),
            'weekly' => $stats->weeklySummary(),
            default => $stats->monthlySummary(),
        };
        abort_unless($summary, 422, 'Nothing to follow up today: no overdue or due-today payments.');
        $ok = $summaries->send($summary, "{$type}_summary", $s, true);

        return ['sent' => $ok];
    }

    /** Run the billing cycle immediately (same as the scheduler tick, ignoring the preferred time). */
    public function runNow()
    {
        Artisan::call('abnexa:run', ['--force-time' => true]);

        return ['output' => trim(Artisan::output())];
    }

    private function payload(NotificationSetting $s): array
    {
        return [
            'settings' => $s,
            'default_templates' => NotificationSetting::DEFAULT_TEMPLATES,
            'sms_driver' => config('services.sms.driver'),
        ];
    }
}
