<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Thin SMS delivery layer for owner reminders. Drivers: "log" (no real sending, for local/demo) and "twilio" (SMS).
 * Messages to customers go over WhatsApp from the app itself (click-to-send), not through this class.
 * Add another provider (MSG91, Fast2SMS, ...) by adding a method and a match arm.
 */
class SmsGateway
{
    /** @return array{status:string,response:string} */
    public function send(string $to, string $message): array
    {
        $driver = config('services.sms.driver', 'log');

        try {
            return match ($driver) {
                'twilio' => $this->twilio($to, $message),
                default => ['status' => 'simulated', 'response' => "Simulated SMS (driver=log). Set SMS_DRIVER=twilio to send for real."],
            };
        } catch (Throwable $e) {
            return ['status' => 'failed', 'response' => $e->getMessage()];
        }
    }

    private function twilio(string $to, string $message): array
    {
        $cfg = config('services.twilio');
        $to = $this->e164($to);
        $from = $cfg['sms_from'];

        $res = Http::asForm()
            ->withBasicAuth($cfg['sid'], $cfg['token'])
            ->post("https://api.twilio.com/2010-04-01/Accounts/{$cfg['sid']}/Messages.json", [
                'From' => $from, 'To' => $to, 'Body' => $message,
            ]);

        return [
            'status' => $res->successful() ? 'sent' : 'failed',
            'response' => mb_substr($res->body(), 0, 500),
        ];
    }

    /** Indian 10-digit numbers get +91; anything with a leading + is kept. */
    private function e164(string $n): string
    {
        $digits = preg_replace('/[^\d+]/', '', $n);
        if (str_starts_with($digits, '+')) {
            return $digits;
        }
        $digits = ltrim($digits, '0');

        return strlen($digits) === 10 ? '+91'.$digits : '+'.$digits;
    }
}
