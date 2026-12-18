<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WarehouseProductStock extends Model
{
    protected $table = 'warehouse_product_stock';
    protected $fillable = ['warehouse_id', 'product_id', 'quantity'];

    protected function casts(): array { return ['quantity' => 'integer']; }

    public function warehouse(): BelongsTo { return $this->belongsTo(Warehouse::class); }
}
