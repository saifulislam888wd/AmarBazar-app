<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Wishlist;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WishlistController extends Controller
{
    public function show(string $sessionId): JsonResponse
    {
        $wishlist = Wishlist::query()->firstWhere('session_id', $sessionId);
        $productIds = $wishlist?->product_ids ?? [];
        $products = Product::query()
            ->whereIn('_id', $productIds)
            ->where('is_active', true)
            ->get();
        $products->each(fn (Product $product) => $product->hidePrivatePricing());

        return response()->json([
            'items' => $products,
        ]);
    }

    public function toggle(Request $request, string $sessionId): JsonResponse
    {
        $productId = $request->input('productId')
            ?? $request->input('product_id')
            ?? $request->json('productId')
            ?? $request->json('product_id')
            ?? $request->json('id');
        $request->merge([
            'productId' => $productId,
        ]);
        $validated = $request->validate([
            'productId' => ['required', 'string', 'exists:products,_id'],
        ]);

        $wishlist = Wishlist::query()->firstOrCreate(
            ['session_id' => $sessionId],
            ['product_ids' => []],
        );
        $productIds = $wishlist->product_ids ?? [];

        if (in_array($validated['productId'], $productIds, true)) {
            $productIds = array_values(array_filter(
                $productIds,
                fn (string $productId) => $productId !== $validated['productId'],
            ));
        } else {
            $productIds[] = $validated['productId'];
        }

        $wishlist->product_ids = $productIds;
        $wishlist->save();
        $products = Product::query()
            ->whereIn('_id', $productIds)
            ->where('is_active', true)
            ->get();
        $products->each(fn (Product $product) => $product->hidePrivatePricing());

        return response()->json([
            'items' => $products,
        ]);
    }
}
