<?php

namespace App\Http\Controllers;

use App\Models\InventoryPurchaseOrder;
use App\Models\InventoryStockTransfer;
use App\Models\InventorySupplier;
use App\Models\Product;
use App\Models\ProductInventory;
use App\Models\Warehouse;
use App\Models\WarehouseProductStock;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;

class InventoryAdminController extends Controller
{
    public function warehouses(): JsonResponse { return response()->json(['data' => Warehouse::query()->withCount('stocks')->orderBy('name')->get()]); }
    public function storeWarehouse(Request $request): JsonResponse { return response()->json(['data' => Warehouse::query()->create($this->warehouseData($request))], 201); }
    public function updateWarehouse(Request $request, Warehouse $warehouse): JsonResponse { $warehouse->update($this->warehouseData($request)); return response()->json(['data' => $warehouse->refresh()->loadCount('stocks')]); }
    public function deleteWarehouse(Warehouse $warehouse): JsonResponse
    {
        $used = $warehouse->stocks()->where('quantity', '>', 0)->exists()
            || InventoryPurchaseOrder::query()->where('warehouse_id', $warehouse->id)->exists()
            || InventoryStockTransfer::query()->where('from_warehouse_id', $warehouse->id)->orWhere('to_warehouse_id', $warehouse->id)->exists();
        if ($used) return response()->json(['message' => 'This warehouse has stock or inventory history. Deactivate it instead.'], 422);
        $warehouse->delete();
        return response()->json(['message' => 'Warehouse deleted.']);
    }

    public function suppliers(): JsonResponse { return response()->json(['data' => InventorySupplier::query()->withCount('purchaseOrders')->orderBy('name')->get()]); }
    public function storeSupplier(Request $request): JsonResponse { return response()->json(['data' => InventorySupplier::query()->create($this->supplierData($request))], 201); }
    public function updateSupplier(Request $request, InventorySupplier $supplier): JsonResponse { $supplier->update($this->supplierData($request)); return response()->json(['data' => $supplier->refresh()->loadCount('purchaseOrders')]); }
    public function deleteSupplier(InventorySupplier $supplier): JsonResponse
    {
        if ($supplier->purchaseOrders()->exists()) return response()->json(['message' => 'This supplier has purchase order history. Deactivate it instead.'], 422);
        $supplier->delete();
        return response()->json(['message' => 'Supplier deleted.']);
    }

    public function purchaseOrders(): JsonResponse
    {
        return response()->json(['data' => InventoryPurchaseOrder::query()->with(['supplier:id,name,company', 'warehouse:id,name'])->latest()->get()]);
    }

    public function storePurchaseOrder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'supplier_id' => ['required', 'integer', 'exists:inventory_suppliers,id'],
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'product_id' => ['required', 'string', 'exists:products,_id'],
            'quantity' => ['required', 'integer', 'min:1', 'max:1000000'],
            'unit_cost' => ['required', 'numeric', 'min:0', 'max:999999999'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $product = Product::query()->findOrFail($validated['product_id']);
        $order = InventoryPurchaseOrder::query()->create([
            ...$validated,
            'product_id' => (string) $product->getKey(),
            'product_name' => $product->name,
            'order_number' => 'PO-'.now()->format('ymd').'-'.Str::upper(Str::random(6)),
            'status' => 'ordered',
        ]);

        return response()->json(['data' => $order->load(['supplier:id,name,company', 'warehouse:id,name'])], 201);
    }

    public function receivePurchaseOrder(InventoryPurchaseOrder $purchaseOrder): JsonResponse
    {
        $received = DB::transaction(function () use ($purchaseOrder) {
            $order = InventoryPurchaseOrder::query()->lockForUpdate()->findOrFail($purchaseOrder->id);
            if ($order->status !== 'ordered') {
                throw ValidationException::withMessages(['status' => ['Only an ordered purchase order can be received.']]);
            }
            $inventory = ProductInventory::query()->where('product_id', $order->product_id)->lockForUpdate()->firstOrFail();
            $inventory->increment('stock', $order->quantity);
            $warehouseStock = WarehouseProductStock::query()->firstOrCreate(
                ['warehouse_id' => $order->warehouse_id, 'product_id' => $order->product_id],
                ['quantity' => 0],
            );
            $warehouseStock->increment('quantity', $order->quantity);
            $order->update(['status' => 'received', 'received_at' => now()]);
            return $order->refresh()->load(['supplier:id,name,company', 'warehouse:id,name']);
        });

        return response()->json(['data' => $received]);
    }

    public function cancelPurchaseOrder(InventoryPurchaseOrder $purchaseOrder): JsonResponse
    {
        if ($purchaseOrder->status !== 'ordered') {
            throw ValidationException::withMessages(['status' => ['Only an ordered purchase order can be cancelled.']]);
        }
        $purchaseOrder->update(['status' => 'cancelled']);
        return response()->json(['data' => $purchaseOrder->refresh()]);
    }

    public function warehouseStocks(): JsonResponse
    {
        return response()->json(['data' => WarehouseProductStock::query()->with('warehouse:id,name')->where('quantity', '>', 0)->latest()->get()]);
    }

    public function stockTransfers(): JsonResponse
    {
        return response()->json(['data' => InventoryStockTransfer::query()->with(['fromWarehouse:id,name', 'toWarehouse:id,name'])->latest()->get()]);
    }

    public function storeStockTransfer(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'string', 'exists:products,_id'],
            'from_warehouse_id' => ['required', 'integer', 'exists:warehouses,id', 'different:to_warehouse_id'],
            'to_warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'quantity' => ['required', 'integer', 'min:1', 'max:1000000'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
        $transfer = DB::transaction(function () use ($validated) {
            $product = Product::query()->findOrFail($validated['product_id']);
            $source = WarehouseProductStock::query()
                ->where('warehouse_id', $validated['from_warehouse_id'])
                ->where('product_id', (string) $product->getKey())
                ->lockForUpdate()
                ->first();
            if (! $source || $source->quantity < $validated['quantity']) {
                throw ValidationException::withMessages(['quantity' => ['The source warehouse does not have enough stock for this transfer.']]);
            }
            $source->decrement('quantity', $validated['quantity']);
            $destination = WarehouseProductStock::query()->firstOrCreate(
                ['warehouse_id' => $validated['to_warehouse_id'], 'product_id' => (string) $product->getKey()],
                ['quantity' => 0],
            );
            $destination->increment('quantity', $validated['quantity']);
            return InventoryStockTransfer::query()->create([
                ...$validated,
                'product_id' => (string) $product->getKey(),
                'product_name' => $product->name,
                'status' => 'completed',
            ])->load(['fromWarehouse:id,name', 'toWarehouse:id,name']);
        });

        return response()->json(['data' => $transfer], 201);
    }

    private function warehouseData(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'city' => ['required', 'string', 'max:120'],
            'address' => ['nullable', 'string', 'max:2000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }

    private function supplierData(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'company' => ['nullable', 'string', 'max:160'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:32'],
            'address' => ['nullable', 'string', 'max:2000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }
}
