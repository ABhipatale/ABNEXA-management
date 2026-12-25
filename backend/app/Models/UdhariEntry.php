<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UdhariEntry extends Model
{
    protected $fillable = ['person_id', 'type', 'amount', 'entry_date', 'payment_mode', 'notes'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:2', 'entry_date' => 'date:Y-m-d'];
    }

    public function person(): BelongsTo
    {
        return $this->belongsTo(UdhariPerson::class, 'person_id');
    }
}
