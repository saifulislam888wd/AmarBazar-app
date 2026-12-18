<?php

namespace App\Models;

use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Model;

class GiftOffer extends Model
{
    protected $table = 'gift_offers';

    protected $primaryKey = '_id';

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = [
        '_id',
        'title',
        'description',
        'specifications',
        'price',
        'stock',
        'image',
        'gallery',
        'is_active',
        'sort_order',
        'reviews',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'stock' => 'integer',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
            'specifications' => 'array',
            'gallery' => 'array',
            'reviews' => 'array',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $gift): void {
            if (! $gift->getKey()) {
                $gift->setAttribute('_id', (string) Str::uuid());
            }
            if ($gift->is_active === null) {
                $gift->is_active = true;
            }
        });
    }
}
