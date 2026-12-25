<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotificationSetting extends Model
{
    public const DEFAULT_TEMPLATES = [
        'monthly' => "Hello {owner_name}, Reminder: {client_name}'s {service} {frequency} payment of ₹{amount} is due on {due_date}. Status: {status}.",
        'yearly' => "Hello {owner_name}, {client_name} {service} annual renewal of ₹{amount} is due on {due_date}. Please check the payment status.",
        'overdue' => "Hello {owner_name}, OVERDUE: {client_name}'s {service} payment of ₹{amount} was due on {due_date} ({days_overdue} days ago). Status: {status}.",
    ];

    protected $fillable = [
        'user_id', 'owner_mobile', 'notify_time', 'reminders_enabled', 'daily_enabled', 'weekly_enabled', 'monthly_enabled',
        'short_offsets', 'yearly_offsets', 'overdue_repeat_days', 'templates',
    ];

    protected function casts(): array
    {
        return [
            'reminders_enabled' => 'boolean',
            'daily_enabled' => 'boolean',
            'weekly_enabled' => 'boolean',
            'monthly_enabled' => 'boolean',
            'short_offsets' => 'array',
            'yearly_offsets' => 'array',
            'templates' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** The single owner's settings row (created with sensible defaults on first use). */
    public static function current(): self
    {
        $user = User::query()->orderBy('id')->first();

        return static::firstOrCreate(['user_id' => $user->id], [
            'owner_mobile' => $user->mobile,
            'short_offsets' => [3, 0],
            'yearly_offsets' => [8, 3, 0],
            'templates' => self::DEFAULT_TEMPLATES,
        ]);
    }

    public function template(string $key): string
    {
        return ($this->templates[$key] ?? null) ?: self::DEFAULT_TEMPLATES[$key];
    }
}
