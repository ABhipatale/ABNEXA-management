<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class NotificationLog extends Model
{
    protected $fillable = ['type', 'title', 'message', 'channel', 'recipient', 'status', 'period_key', 'meta', 'is_read', 'sent_at'];

    protected function casts(): array
    {
        return ['meta' => 'array', 'is_read' => 'boolean', 'sent_at' => 'datetime'];
    }
}
