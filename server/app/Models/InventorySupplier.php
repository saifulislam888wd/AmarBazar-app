<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class InventorySupplier extends Model
{
    protected $fillable = ['name', 'company', 'email', 'phone', 'address', 'is_active'];

    protected function casts(): array { return ['is_active' => 'boolean']; }

    public function purchaseOrders(): HasMany { return $this->hasMany(InventoryPurchaseOrder::class, 'supplier_id'); }
}
