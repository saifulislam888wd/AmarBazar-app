<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ShippingZone extends Model
{
    protected $fillable = ['name', 'city', 'area', 'delivery_fee', 'estimated_days', 'is_active'];

    protected function casts(): array
    {
        return ['delivery_fee' => 'decimal:2', 'estimated_days' => 'integer', 'is_active' => 'boolean'];
    }
}
