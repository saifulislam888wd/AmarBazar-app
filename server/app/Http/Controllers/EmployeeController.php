<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use App\Models\AdminSidebarItem;
use App\Services\OrderStatusService;
use App\Services\ProductCatalogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class EmployeeController extends Controller
{
    public function tasks(Request $request, ProductCatalogService $catalog): JsonResponse
    {
        $employee = $request->user();
        $employeeType = $employee->employee_type;
        $officeLayer = $employee->office_layer_id
            ? AdminSidebarItem::query()->find($employee->office_layer_id)
            : null;
        abort_unless($officeLayer, 403, 'An admin must assign an office layer before employee access is enabled.');
        if (!in_array($employeeType, ['orders', 'products'], true)) {
            return response()->json([
                'employee_type' => null,
                'office_layer' => ['id' => (string) $officeLayer->id, 'name' => $officeLayer->name],
                'orders' => [],
                'products' => [],
            ]);
        }
        $canManageOrders = $employeeType === 'orders';
        $canManageProducts = $employeeType === 'products';
        $orders = $canManageOrders
            ? Order::query()
                ->where(function ($query) {
                    $query->whereNull('order_type')
                        ->orWhere('order_type', '!=', 'challan');
                })
                ->with(['user:id,name,email', 'items'])
                ->latest()
                ->get()
            : [];
        $products = [];

        if ($canManageProducts) {
            $products = Product::query()
                ->with(['category:id,name', 'brand:id,name'])
                ->latest()
                ->get();
            $catalog->attachInventory($products);
            $products->each(fn (Product $product) => $product->hidePrivatePricing());
        }

        return response()->json([
            'employee_type' => $employeeType,
            'office_layer' => ['id' => (string) $officeLayer->id, 'name' => $officeLayer->name],
            'orders' => $orders,
            'products' => $products,
        ]);
    }

    public function updateOrderStatus(Request $request, Order $order, OrderStatusService $statusService): JsonResponse
    {
        $employee = $request->user();
        abort_unless($employee->employee_type === 'orders', 403);

        $validated = $request->validate([
            'status' => ['required', Rule::in(['confirmed', 'processing', 'shipped', 'delivered', 'cancelled'])],
        ]);

        $updatedOrder = DB::transaction(function () use ($employee, $order, $statusService, $validated) {
            $lockedOrder = Order::query()->lockForUpdate()->findOrFail($order->id);
            return $statusService->update($lockedOrder, $validated['status'])
                ->load(['user:id,name,email', 'items']);
        });

        return response()->json(['data' => $updatedOrder]);
    }

    public function updateProduct(Request $request, Product $product, ProductCatalogService $catalog): JsonResponse
    {
        abort_unless($request->user()->employee_type === 'products', 403);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'sku' => ['sometimes', 'nullable', 'string', 'max:100', Rule::unique('products', 'sku')->ignore($product->getKey(), '_id')],
            'image_url' => ['sometimes', 'nullable', 'url', 'max:2048'],
            'description' => ['sometimes', 'nullable', 'string'],
            'price' => ['sometimes', 'required', 'integer', 'min:0'],
            'stock' => ['sometimes', 'required', 'integer', 'min:0'],
            'category_id' => ['sometimes', 'nullable', 'string', 'exists:categories,_id'],
            'brand_id' => ['sometimes', 'nullable', 'string', 'exists:brands,_id'],
            'attributes' => ['sometimes', 'array'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if (array_key_exists('price', $validated) && isset($product->cost_price)) {
            $marketPrice = Product::calculateMarketPrice(
                (float) $product->cost_price,
                (string) $product->profit_type,
                (float) $product->profit_value,
            );

            if ($validated['price'] > $marketPrice) {
                throw ValidationException::withMessages([
                    'price' => 'Selling price cannot exceed the product market price.',
                ]);
            }

            $validated['discount_percentage'] = $marketPrice > 0
                ? (int) round(($marketPrice - $validated['price']) / $marketPrice * 100)
                : 0;
        }

        $stock = $validated['stock'] ?? null;
        unset($validated['stock']);

        if ($validated !== []) {
            $product->update($validated);
        }

        if ($stock !== null) {
            DB::transaction(function () use ($catalog, $product, $stock) {
                $catalog->requireInventory((string) $product->getKey(), true)->update(['stock' => $stock]);
            });
        }

        $product->refresh()->load(['category:id,name', 'brand:id,name']);

        $product = $catalog->attachInventory($product->newCollection([$product]))->first();
        $product->hidePrivatePricing();

        return response()->json(['data' => $product]);
    }
}
