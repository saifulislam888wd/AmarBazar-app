<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MarketingMessage extends Model
{
    protected $table = 'marketing_messages';

    protected $fillable = ['channel', 'title', 'subject', 'content', 'status', 'scheduled_at'];

    protected function casts(): array
    {
        return ['scheduled_at' => 'datetime'];
    }
}
