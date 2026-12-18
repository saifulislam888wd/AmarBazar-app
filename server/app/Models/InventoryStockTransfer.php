<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InventoryStockTransfer extends Model
{
    protected $fillable = ['product_id', 'product_name', 'from_warehouse_id', 'to_warehouse_id', 'quantity', 'status', 'notes'];

    protected function casts(): array { return ['quantity' => 'integer']; }

    public function fromWarehouse(): BelongsTo { return $this->belongsTo(Warehouse::class, 'from_warehouse_id'); }
    public function toWarehouse(): BelongsTo { return $this->belongsTo(Warehouse::class, 'to_warehouse_id'); }
}
