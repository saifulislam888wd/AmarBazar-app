<?php

namespace App\Services;

use App\Models\Product;
use App\Models\ProductInventory;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\ModelNotFoundException;

class ProductCatalogService
{
    public function attachInventory(Collection $products): Collection
    {
        $inventory = ProductInventory::query()
            ->whereIn('product_id', $products->map(fn (Product $product) => (string) $product->getKey()))
            ->with('assignedEmployee:id,name')
            ->get()
            ->keyBy('product_id');

        foreach ($products as $product) {
            $item = $inventory->get((string) $product->getKey());

            if (! $item) {
                throw (new ModelNotFoundException)->setModel(ProductInventory::class, [$product->getKey()]);
            }

            $product->setAttribute('stock', $item->stock);
            $product->setAttribute('assigned_employee_id', $item->assigned_employee_id);
            $product->setRelation('assignedEmployee', $item->assignedEmployee);
        }

        return $products;
    }

    public function requireInventory(string $productId, bool $lock = false): ProductInventory
    {
        $query = ProductInventory::query()->where('product_id', $productId);

        if ($lock) {
            $query->lockForUpdate();
        }

        return $query->firstOrFail();
    }
}
