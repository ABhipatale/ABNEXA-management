<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PaymentReminder extends Model
{
    protected $fillable = ['payment_id', 'stage', 'remind_on', 'status', 'sent_at', 'send_count'];

    protected function casts(): array
    {
        return ['remind_on' => 'date:Y-m-d', 'sent_at' => 'datetime'];
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }

    public function logs(): HasMany
    {
        return $this->hasMany(ReminderLog::class);
    }
}
