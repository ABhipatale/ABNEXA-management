<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** Someone you lend to or borrow from. Balance = gave - got: above zero they owe you, below zero you owe them. */
class UdhariPerson extends Model
{
    protected $table = 'udhari_people';

    protected $fillable = ['name', 'mobile', 'settle_on', 'notes'];

    protected function casts(): array
    {
        return ['settle_on' => 'date:Y-m-d'];
    }

    public function entries(): HasMany
    {
        return $this->hasMany(UdhariEntry::class, 'person_id');
    }

    public function scopeWithBalance($q)
    {
        return $q->withSum(['entries as gave' => fn ($e) => $e->where('type', 'gave')], 'amount')
            ->withSum(['entries as got' => fn ($e) => $e->where('type', 'got')], 'amount')
            ->withMax('entries as last_entry_on', 'entry_date');
    }

    public function balance(): float
    {
        return round((float) $this->gave - (float) $this->got, 2);
    }
}
