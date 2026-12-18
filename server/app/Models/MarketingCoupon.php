<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MarketingCoupon extends Model
{
    protected $table = 'marketing_coupons';

    protected $fillable = ['code', 'discount_type', 'discount_value', 'minimum_order', 'usage_limit', 'starts_at', 'ends_at', 'is_active'];

    protected function casts(): array
    {
        return ['discount_value' => 'decimal:2', 'minimum_order' => 'decimal:2', 'usage_limit' => 'integer', 'usage_count' => 'integer', 'starts_at' => 'datetime', 'ends_at' => 'datetime', 'is_active' => 'boolean'];
    }
}
