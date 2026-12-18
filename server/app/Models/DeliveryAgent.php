<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DeliveryAgent extends Model
{
    protected $fillable = ['name', 'phone', 'email', 'vehicle_type', 'zone_ids', 'status'];

    protected function casts(): array
    {
        return ['zone_ids' => 'array'];
    }
}
