<?php

namespace App\Models;

use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Model;

class Conversation extends Model
{
    protected $table = 'conversations';

    protected $primaryKey = '_id';

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = [
        '_id',
        'customer_id',
        'title',
        'messages',
        'last_message_at',
    ];

    protected function casts(): array
    {
        return [
            'customer_id' => 'integer',
            'messages' => 'array',
            'last_message_at' => 'immutable_datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $conversation): void {
            if (! $conversation->getKey()) {
                $conversation->setAttribute('_id', (string) Str::uuid());
            }
        });
    }
}
