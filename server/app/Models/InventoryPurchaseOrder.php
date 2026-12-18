<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InventoryPurchaseOrder extends Model
{
    protected $fillable = ['order_number', 'supplier_id', 'warehouse_id', 'product_id', 'product_name', 'quantity', 'unit_cost', 'status', 'notes', 'received_at'];

    protected function casts(): array { return ['quantity' => 'integer', 'unit_cost' => 'decimal:2', 'received_at' => 'datetime']; }

    public function supplier(): BelongsTo { return $this->belongsTo(InventorySupplier::class, 'supplier_id'); }
    public function warehouse(): BelongsTo { return $this->belongsTo(Warehouse::class); }
}
