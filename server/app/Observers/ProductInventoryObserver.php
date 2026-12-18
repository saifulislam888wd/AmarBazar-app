<?php

namespace App\Observers;

use App\Models\Product;
use App\Models\ProductInventory;
use App\Models\ProductStockNotification;
use Illuminate\Support\Facades\DB;

class ProductInventoryObserver
{
    public function updated(ProductInventory $inventory): void
    {
        if (! $inventory->wasChanged('stock')) {
            return;
        }

        $previousStock = (int) $inventory->getOriginal('stock');
        $currentStock = (int) $inventory->stock;

        if ($previousStock <= 0 || $currentStock !== 0) {
            return;
        }

        $productId = (string) $inventory->product_id;

        DB::afterCommit(function () use ($productId, $currentStock): void {
            try {
                $product = Product::query()->find($productId);
                if (! $product) {
                    return;
                }

                ProductStockNotification::query()->create([
                    'product_id' => (string) $product->getKey(),
                    'product_name' => (string) $product->name,
                    'stock' => $currentStock,
                ]);
            } catch (\Throwable $exception) {
                report($exception);
            }
        });
    }
}
