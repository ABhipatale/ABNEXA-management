<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class ServiceActivity extends Model
{
    protected $fillable = [
        'client_id', 'subscription_id', 'title', 'description', 'activity_date', 'status',
        'priority', 'amount', 'attachment_path', 'attachment_name',
    ];

    protected $appends = ['attachment_url'];

    protected function casts(): array
    {
        return ['activity_date' => 'date:Y-m-d', 'amount' => 'decimal:2'];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function subscription(): BelongsTo
    {
        return $this->belongsTo(Subscription::class);
    }

    public function getAttachmentUrlAttribute(): ?string
    {
        return $this->attachment_path ? Storage::disk('public')->url($this->attachment_path) : null;
    }
}
