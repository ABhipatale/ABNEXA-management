<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Payment extends Model
{
    protected $fillable = [
        'subscription_id', 'client_id', 'amount', 'waived_amount', 'due_date', 'period_label', 'status', 'is_partial', 'balance_of_id', 'paid_at',
        'payment_method', 'payment_mode', 'reference', 'receipt_no', 'notes',
    ];

    protected $appends = ['display_status'];

    protected function casts(): array
    {
        return ['due_date' => 'date:Y-m-d', 'paid_at' => 'date:Y-m-d', 'amount' => 'decimal:2', 'waived_amount' => 'decimal:2', 'is_partial' => 'boolean'];
    }

    public function subscription(): BelongsTo
    {
        return $this->belongsTo(Subscription::class);
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    /** For a balance row: the part-payment it is the remainder of. */
    public function balanceOf(): BelongsTo
    {
        return $this->belongsTo(Payment::class, 'balance_of_id');
    }

    public function reminders(): HasMany
    {
        return $this->hasMany(PaymentReminder::class);
    }

    /** pending | overdue | paid | cancelled */
    public function getDisplayStatusAttribute(): string
    {
        if ($this->status === 'pending' && $this->due_date->lt(today())) {
            return 'overdue';
        }

        return $this->status;
    }

    public function scopePaid($q)
    {
        return $q->where('status', 'paid');
    }

    public function scopePending($q)
    {
        return $q->where('status', 'pending');
    }

    public function scopeOverdue($q)
    {
        return $q->where('status', 'pending')->whereDate('due_date', '<', today());
    }
}
