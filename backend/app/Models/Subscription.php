<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Subscription extends Model
{
    public const FREQUENCIES = ['monthly', 'quarterly', 'yearly', 'one_time', 'custom'];

    protected $fillable = [
        'client_id', 'service_id', 'title', 'description', 'start_date', 'end_date', 'amount',
        'payment_type', 'billing_frequency', 'custom_interval_days', 'anchor_day', 'next_due_date', 'resumed_on',
        'status', 'payment_method_pref', 'notes',
        'milestones', 'domain', 'provider', 'cost_price',
    ];

    protected $appends = ['payment_status'];

    protected function casts(): array
    {
        return [
            'start_date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'next_due_date' => 'date:Y-m-d',
            'resumed_on' => 'date:Y-m-d',
            'amount' => 'decimal:2',
            'cost_price' => 'decimal:2',
            'milestones' => 'array',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function activities(): HasMany
    {
        return $this->hasMany(ServiceActivity::class);
    }

    /** Derived from the open payment: pending | overdue | paid. */
    public function getPaymentStatusAttribute(): string
    {
        $open = $this->relationLoaded('payments')
            ? $this->payments->where('status', 'pending')->sortBy('due_date')->first()
            : $this->payments()->where('status', 'pending')->orderBy('due_date')->first();

        if (! $open) {
            return 'paid';
        }

        return $open->due_date->lt(today()) ? 'overdue' : 'pending';
    }

    /** A one-time project split into instalments (each milestone is its own bill). */
    public function hasMilestones(): bool
    {
        return ! $this->isRecurring() && ! empty($this->milestones);
    }

    public function isRecurring(): bool
    {
        return $this->billing_frequency !== 'one_time';
    }
}
