<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Warehouse extends Model
{
    protected $fillable = ['name', 'city', 'address', 'is_active'];

    protected function casts(): array { return ['is_active' => 'boolean']; }

    public function stocks(): HasMany { return $this->hasMany(WarehouseProductStock::class); }
}
