<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Money that is not a client payment: an expense (out) or other income (in). Unpaid = a bill to pay. */
class Transaction extends Model
{
    protected $fillable = [
        'type', 'amount', 'title', 'category', 'party', 'client_id', 'due_on', 'paid_on',
        'payment_mode', 'repeats', 'anchor_day', 'rolled', 'notes',
    ];

    protected $appends = ['display_status'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:2', 'due_on' => 'date:Y-m-d', 'paid_on' => 'date:Y-m-d', 'rolled' => 'boolean', 'recorded_at' => 'datetime'];
    }

    protected static function booted(): void
    {
        static::saving(function (self $t) {
            if (! $t->paid_on) {
                $t->recorded_at = null;
            } elseif (! $t->recorded_at) {
                $t->recorded_at = now();
            }
        });
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    /** paid | pending | overdue */
    public function getDisplayStatusAttribute(): string
    {
        if ($this->paid_on) {
            return 'paid';
        }

        return $this->due_on?->lt(today()) ? 'overdue' : 'pending';
    }

    public function scopeUnpaid($q)
    {
        return $q->whereNull('paid_on');
    }
}
