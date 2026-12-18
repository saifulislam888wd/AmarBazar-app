<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PaymentGatewaySetting extends Model
{
    protected $fillable = ['provider', 'merchant_id', 'environment', 'public_key', 'secret_key', 'is_active'];

    protected $hidden = ['secret_key'];

    protected function casts(): array
    {
        return ['secret_key' => 'encrypted', 'is_active' => 'boolean'];
    }
}
