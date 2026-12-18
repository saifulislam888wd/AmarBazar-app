<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OrderItem extends Model
{
    protected $hidden = ['cost_price'];

    protected $fillable = [
        'product_id',
        'product_id',
        'product_name',
        'quantity',
        'unit_price',
        'line_total',
        'cost_price',
        'variant_id',
        'variant_label',
        'unit',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:3',
            'unit_price' => 'decimal:2',
            'line_total' => 'decimal:2',
            'cost_price' => 'decimal:2',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
