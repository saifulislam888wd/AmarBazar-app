<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Product extends Model
{
    public const PRIVATE_PRICING_FIELDS = ['cost_price', 'profit_type', 'profit_value', 'discount_amount'];

    protected $table = 'products';

    protected $primaryKey = '_id';

    protected $keyType = 'string';

    public $incrementing = false;

    protected static function booted(): void
    {
        static::creating(function (self $product) {
            if (! $product->getKey()) {
                $product->setAttribute('_id', (string) Str::uuid());
            }
            if ($product->is_active === null) {
                $product->is_active = true;
            }
        });
    }

    protected $fillable = [
        '_id',
        'name',
        'sku',
        'image_url',
        'description',
        'price',
        'cost_price',
        'profit_type',
        'profit_value',
        'discount_amount',
        'discount_percentage',
        'category_id',
        'brand_id',
        'status',
        'is_featured',
        'tax_percentage',
        'low_stock_alert',
        'tags',
        'seo_title',
        'seo_description',
        'attributes',
        'is_active',
        'reviews',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'tax_percentage' => 'decimal:2',
            'is_featured' => 'boolean',
            'is_active' => 'boolean',
            'tags' => 'array',
            'attributes' => 'array',
            'reviews' => 'array',
        ];
    }

    public static function calculateMarketPrice(float $costPrice, string $profitType, float $profitValue): float
    {
        $profit = $profitType === 'percentage' ? $costPrice * $profitValue / 100 : $profitValue;

        return round($costPrice + $profit, 2);
    }

    public function hidePrivatePricing(): static
    {
        return $this->makeHidden(self::PRIVATE_PRICING_FIELDS);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id', '_id');
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class, 'brand_id', '_id');
    }
}
