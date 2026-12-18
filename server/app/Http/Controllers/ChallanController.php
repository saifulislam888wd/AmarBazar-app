<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use App\Models\ProductInventory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ChallanController extends Controller
{
    public function index(): JsonResponse
    {
        $challans = Order::query()
            ->where('order_type', 'challan')
            ->with('items')
            ->latest()
            ->get()
            ->map(fn (Order $order) => $this->formatChallan($order));

        return response()->json($challans);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'orderItems' => ['required', 'array', 'min:1', 'max:100'],
            'orderItems.*.product' => ['required', 'string', 'max:64', 'distinct'],
            'orderItems.*.qty' => ['required', 'integer', 'min:1', 'max:999'],
            'challanInfo' => ['nullable', 'array'],
            'challanInfo.customerName' => ['nullable', 'string', 'max:255'],
            'challanInfo.customerPhone' => ['nullable', 'string', 'max:32'],
            'challanInfo.customerAddress' => ['nullable', 'string', 'max:2000'],
            'challanInfo.customerCity' => ['nullable', 'string', 'max:255'],
            'challanInfo.note' => ['nullable', 'string', 'max:2000'],
            'paymentMethod' => ['required', 'string', 'max:32'],
            'deliveryCharge' => ['required', 'numeric', 'min:0', 'max:99999999'],
        ]);

        $order = DB::transaction(function () use ($request, $validated) {
            $items = collect($validated['orderItems']);
            $productIds = $items->pluck('product')->map(fn ($id) => (string) $id);
            $products = Product::query()
                ->whereIn('_id', $productIds)
                ->where('is_active', true)
                ->get()
                ->keyBy(fn (Product $product) => (string) $product->getKey());

            if ($products->count() !== $items->count()) {
                throw ValidationException::withMessages([
                    'orderItems' => ['One or more selected products are unavailable.'],
                ]);
            }

            $inventory = ProductInventory::query()
                ->whereIn('product_id', $productIds)
                ->lockForUpdate()
                ->get()
                ->keyBy('product_id');

            if ($inventory->count() !== $items->count()) {
                throw ValidationException::withMessages([
                    'orderItems' => ['Inventory information is missing for a selected product.'],
                ]);
            }

            $subtotal = 0;
            $orderItems = [];
            foreach ($items as $item) {
                $productId = (string) $item['product'];
                $product = $products->get($productId);
                $stock = $inventory->get($productId);
                $quantity = (int) $item['qty'];

                if ($stock->stock < $quantity) {
                    throw ValidationException::withMessages([
                        'orderItems' => ["Insufficient stock for {$product->name} (available: {$stock->stock})."],
                    ]);
                }

                $price = (int) round((float) $product->price);
                $lineTotal = $price * $quantity;
                $subtotal += $lineTotal;
                $orderItems[] = [
                    'product_id' => $productId,
                    'product_name' => $product->name,
                    'quantity' => $quantity,
                    'unit_price' => $price,
                    'line_total' => $lineTotal,
                    'cost_price' => $product->cost_price,
                ];
            }

            $customer = $validated['challanInfo'] ?? [];
            $deliveryCharge = (float) $validated['deliveryCharge'];
            $order = Order::query()->create([
                'user_id' => $request->user()->id,
                'order_number' => 'CH-'.Str::upper(Str::random(12)),
                'status' => 'completed',
                'order_type' => 'challan',
                'challan_info' => $customer,
                'shipping_name' => $customer['customerName'] ?? 'Walk-in customer',
                'shipping_phone' => $customer['customerPhone'] ?? '-',
                'shipping_address' => $customer['customerAddress'] ?? '-',
                'shipping_city' => $customer['customerCity'] ?? '',
                'payment_method' => $validated['paymentMethod'],
                'subtotal' => $subtotal,
                'delivery_charge' => $deliveryCharge,
                'total' => $subtotal + $deliveryCharge,
            ]);

            $order->items()->createMany($orderItems);
            foreach ($items as $item) {
                $inventory->get((string) $item['product'])->decrement('stock', (int) $item['qty']);
            }

            return $order->load('items');
        });

        return response()->json($this->formatChallan($order), 201);
    }

    private function formatChallan(Order $order): array
    {
        return [
            '_id' => (string) $order->id,
            'challanInfo' => $order->challan_info ?? [],
            'orderItems' => $order->items->map(fn ($item) => [
                'product' => (string) $item->product_id,
                'name' => $item->product_name,
                'price' => (float) $item->unit_price,
                'qty' => (int) $item->quantity,
            ])->values(),
            'subtotal' => (float) $order->subtotal,
            'deliveryCharge' => (float) $order->delivery_charge,
            'grandTotal' => (float) $order->total,
            'paymentMethod' => $order->payment_method,
            'createdAt' => $order->created_at,
        ];
    }
}
