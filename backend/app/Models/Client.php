<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Client extends Model
{
    protected $fillable = [
        'name', 'business_name', 'mobile', 'whatsapp', 'email', 'address',
        'category', 'registered_on', 'notes', 'is_active',
    ];

    protected function casts(): array
    {
        return ['registered_on' => 'date:Y-m-d', 'is_active' => 'boolean'];
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function activities(): HasMany
    {
        return $this->hasMany(ServiceActivity::class);
    }

    /** "Business Name (Client Name)" label used in messages. */
    public function getDisplayNameAttribute(): string
    {
        return $this->business_name ?: $this->name;
    }
}
