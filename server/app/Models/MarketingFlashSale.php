<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MarketingFlashSale extends Model
{
    protected $table = 'marketing_flash_sales';

    protected $fillable = ['title', 'discount_label', 'product_ids', 'starts_at', 'ends_at', 'is_active'];

    protected function casts(): array
    {
        return ['product_ids' => 'array', 'starts_at' => 'datetime', 'ends_at' => 'datetime', 'is_active' => 'boolean'];
    }
}
