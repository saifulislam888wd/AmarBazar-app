<?php

namespace App\Models;

use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Model;

class ProductStockNotification extends Model
{
    protected $table = 'product_stock_notifications';

    protected $primaryKey = '_id';

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = [
        '_id',
        'product_id',
        'product_name',
        'stock',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $notification): void {
            if (! $notification->getKey()) {
                $notification->setAttribute('_id', (string) Str::uuid());
            }
        });
    }
}
