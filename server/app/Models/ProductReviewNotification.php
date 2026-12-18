<?php

namespace App\Models;

use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Model;

class ProductReviewNotification extends Model
{
    protected $table = 'product_review_notifications';

    protected $primaryKey = '_id';

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = [
        '_id',
        'review_id',
        'product_id',
        'product_name',
        'customer_name',
        'comment',
        'review_created_at',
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
