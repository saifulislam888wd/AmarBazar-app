<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use App\Models\ProductInventory;
use App\Services\CouponService;
use App\Services\OrderStatusService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CustomerOrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json($request->user()->orders()
            ->with('items')
            ->latest()
            ->paginate(20));
    }

    public function store(Request $request, CouponService $couponService): JsonResponse
    {
        $validated = $request->validate([
            'shipping_name' => ['required', 'string', 'max:255'],
            'shipping_phone' => ['required', 'string', 'max:32'],
            'shipping_address' => ['required', 'string', 'max:2000'],
            'shipping_city' => ['required', 'string', 'max:255'],
            'payment_method' => ['sometimes', 'string', 'in:COD,bKash,Nagad,SSLCommerz'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.product_id' => ['required', 'string', 'max:64'],
            'items.*.quantity' => ['required', 'numeric', 'decimal:0,3', 'gt:0', 'max:999999'],
            'items.*.variant_id' => ['nullable', 'string', 'max:100'],
            'items.*.unit' => ['nullable', 'string', 'max:24'],
            'coupon_code' => ['nullable', 'string', 'max:40'],
        ]);

        $order = DB::transaction(function () use ($request, $validated, $couponService) {
            $productIds = collect($validated['items'])
                ->pluck('product_id')
                ->map(fn ($id) => (string) $id)
                ->unique()
                ->values();
            $products = Product::query()
                ->whereIn('_id', $productIds)
                ->where('is_active', true)
                ->orderBy('_id')
                ->lockForUpdate()
                ->get()
                ->keyBy(fn (Product $product) => (string) $product->getKey());

            if ($products->count() !== $productIds->count()) {
                throw ValidationException::withMessages([
                    'items' => ['একটি বা একাধিক পণ্য এখন আর পাওয়া যাচ্ছে না।'],
                ]);
            }

            $inventory = ProductInventory::query()
                ->whereIn('product_id', $productIds)
                ->orderBy('product_id')
                ->lockForUpdate()
                ->get()
                ->keyBy('product_id');

            if ($inventory->count() !== $productIds->count()) {
                throw ValidationException::withMessages([
                    'items' => ['একটি বা একাধিক পণ্যের inventory পাওয়া যাচ্ছে না।'],
                ]);
            }

            $subtotal = 0;
            $itemRows = [];
            $requestedByProduct = [];
            $requestedByVariant = [];

            foreach ($validated['items'] as $item) {
                $productId = (string) $item['product_id'];
                $product = $products->get($productId);
                $quantity = (float) $item['quantity'];
                $attributes = $product->attributes ?? [];
                $unit = $attributes['unit'] ?? 'piece';
                $weightBased = (bool) ($attributes['weightBased'] ?? false);
                $quantityStep = $weightBased
                    ? max(0.001, (float) ($attributes['quantityStep'] ?? 0.001))
                    : max(1, (int) ($attributes['quantityStep'] ?? 1));
                if (! $weightBased && abs($quantity - round($quantity)) > 0.000001) {
                    throw ValidationException::withMessages([
                        'items' => ["{$product->name} পণ্যের quantity পূর্ণসংখ্যা হতে হবে।"],
                    ]);
                }
                $quantityUnits = $quantity / $quantityStep;
                if (abs($quantityUnits - round($quantityUnits)) > 0.000001) {
                    throw ValidationException::withMessages([
                        'items' => ["{$product->name} পণ্যের quantity {$quantityStep} ধাপে নির্বাচন করুন।"],
                    ]);
                }
                $stockQuantity = $weightBased ? (int) round($quantity * 1000) : (int) $quantity;
                if ($stockQuantity <= 0) {
                    throw ValidationException::withMessages([
                        'items' => ["{$product->name} পণ্যের পরিমাণ গ্রহণযোগ্য নয়।"],
                    ]);
                }
                if (isset($item['unit']) && $item['unit'] !== $unit) {
                    throw ValidationException::withMessages([
                        'items' => ["{$product->name} পণ্যের unit পরিবর্তিত হয়েছে।"],
                    ]);
                }

                $requestedByProduct[$productId] = ($requestedByProduct[$productId] ?? 0) + $stockQuantity;

                $variants = $attributes['colorVariants'] ?? [];
                $variantId = $item['variant_id'] ?? null;
                $variantLabel = null;
                $selectedVariant = null;
                if ($variants) {
                    $variantIndex = collect($variants)->search(
                        fn ($variant) => (string) ($variant['id'] ?? $variant['_id'] ?? '') === (string) $variantId
                    );
                    if ($variantId === null || $variantIndex === false) {
                        throw ValidationException::withMessages([
                            'items' => ["{$product->name} পণ্যের color নির্বাচনটি সঠিক নয়।"],
                        ]);
                    }

                    $variant = $variants[$variantIndex];
                    $selectedVariant = $variant;
                    $variantLabel = implode(' / ', array_filter([
                        $variant['color'] ?? null,
                        $variant['size'] ?? null,
                    ], fn ($value) => is_string($value) && trim($value) !== ''));
                    $variantKey = $productId.'::'.$variantId;
                    $requestedByVariant[$variantKey] = [
                        'product_id' => $productId,
                        'variant_id' => (string) $variantId,
                        'quantity' => ($requestedByVariant[$variantKey]['quantity'] ?? 0) + $stockQuantity,
                    ];
                } elseif ($variantId !== null) {
                    throw ValidationException::withMessages([
                        'items' => ["{$product->name} পণ্যের color variant আর উপলব্ধ নেই।"],
                    ]);
                }

                $unitPrice = round((float) ($selectedVariant['price'] ?? $product->price), 2);
                $lineTotal = round($unitPrice * $quantity, 2);
                $subtotal = round($subtotal + $lineTotal, 2);

                $itemRows[] = [
                    'product_id' => $productId,
                    'product_name' => $product->name,
                    'quantity' => round($quantity, 3),
                    'unit_price' => $unitPrice,
                    'line_total' => $lineTotal,
                    'cost_price' => $product->cost_price,
                    'variant_id' => $variantId,
                    'variant_label' => $variantLabel,
                    'unit' => $unit,
                ];
            }

            foreach ($requestedByProduct as $productId => $quantity) {
                if ((float) $inventory->get($productId)->stock < $quantity) {
                    throw ValidationException::withMessages([
                        'items' => ["{$products->get($productId)->name} পণ্যের পর্যাপ্ত stock নেই।"],
                    ]);
                }
            }

            foreach ($requestedByVariant as $requestForVariant) {
                $product = $products->get($requestForVariant['product_id']);
                $attributes = $product->attributes ?? [];
                $variants = $attributes['colorVariants'] ?? [];
                $variantIndex = collect($variants)->search(
                    fn ($variant) => (string) ($variant['id'] ?? $variant['_id'] ?? '') === $requestForVariant['variant_id']
                );
                if ($variantIndex === false || (float) ($variants[$variantIndex]['stock'] ?? 0) < $requestForVariant['quantity']) {
                    throw ValidationException::withMessages([
                        'items' => ["{$product->name} পণ্যের নির্বাচিত color-এর পর্যাপ্ত stock নেই।"],
                    ]);
                }

                $variants[$variantIndex]['stock'] = round(
                    (float) $variants[$variantIndex]['stock'] - $requestForVariant['quantity'],
                    3
                );
                $attributes['colorVariants'] = $variants;
                $product->attributes = $attributes;
                $product->save();
            }

            $couponResult = ! empty($validated['coupon_code'])
                ? $couponService->validate($validated['coupon_code'], $subtotal, true)
                : null;
            $couponDiscount = $couponResult['discount_amount'] ?? 0;
            $taxableSubtotal = max(0, $subtotal - $couponDiscount);
            $taxAmount = $taxableSubtotal > 0 ? round($taxableSubtotal * 0.2) : 0;
            $deliveryCharge = $taxableSubtotal > 0 && $taxableSubtotal < 500 ? 30 : 0;

            $order = $request->user()->orders()->create([
                'order_number' => 'AB-'.Str::upper(Str::random(12)),
                'status' => 'pending',
                'shipping_name' => $validated['shipping_name'],
                'shipping_phone' => $validated['shipping_phone'],
                'shipping_address' => $validated['shipping_address'],
                'shipping_city' => $validated['shipping_city'],
                'payment_method' => $validated['payment_method'] ?? 'COD',
                'subtotal' => $subtotal,
                'total' => round($taxableSubtotal + $taxAmount + $deliveryCharge, 2),
                'coupon_code' => $couponResult['coupon']->code ?? null,
                'coupon_discount' => $couponDiscount,
                'tax_amount' => $taxAmount,
                'delivery_charge' => $deliveryCharge,
            ]);

            $order->items()->createMany($itemRows);

            $request->user()->forceFill([
                'phone' => $validated['shipping_phone'],
                'shipping_address' => [
                    'address' => $validated['shipping_address'],
                    'city' => $validated['shipping_city'],
                    'phone' => $validated['shipping_phone'],
                ],
            ])->save();

            foreach ($requestedByProduct as $productId => $quantity) {
                $inventory->get($productId)->decrement('stock', $quantity);
            }
            if ($couponResult) {
                $couponResult['coupon']->increment('usage_count');
            }

            return $order->load('items');
        });

        return response()->json(['data' => $order], 201);
    }

    public function show(Request $request, Order $order): JsonResponse
    {
        abort_unless($order->user_id === $request->user()->id, 404);

        return response()->json(['data' => $order->load('items')]);
    }

    public function confirmReceived(Request $request, Order $order, OrderStatusService $statusService): JsonResponse
    {
        abort_unless($order->user_id === $request->user()->id, 404);

        if ($order->status !== 'delivered') {
            throw ValidationException::withMessages([
                'status' => ['শুধু delivered order-এর receipt নিশ্চিত করা যাবে।'],
            ]);
        }

        return response()->json([
            'data' => $statusService->update($order, 'completed')->load('items'),
        ]);
    }
}
