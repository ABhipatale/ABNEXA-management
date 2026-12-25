<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** What the owner actually had in cash and in the bank when they last counted. */
class CashBalance extends Model
{
    protected $fillable = ['cash', 'bank', 'counted_on'];

    protected function casts(): array
    {
        return ['cash' => 'float', 'bank' => 'float', 'counted_on' => 'date:Y-m-d'];
    }
}
