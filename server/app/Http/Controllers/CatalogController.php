<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Brand;
use App\Models\CampaignBanner;
use App\Models\Product;
use App\Models\ProductReviewNotification;
use App\Services\ProductCatalogService;
use App\Services\CatalogCacheService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CatalogController extends Controller
{
    public function bootstrap(CatalogCacheService $cache, ProductCatalogService $catalog): JsonResponse
    {
        $payload = $cache->remember('bootstrap:v2', 60, function () use ($catalog) {
            $categories = Category::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get(['_id', 'name', 'icon', 'background_image', 'parent_id', 'sort_order'])
                ->toArray();

            $brands = Brand::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['_id', 'name'])
                ->toArray();

            $products = Product::query()
                ->where('is_active', true)
                ->with(['category:_id,name', 'brand:_id,name'])
                ->latest()
                ->simplePaginate(24);

            $catalog->attachInventory($products->getCollection())
                ->each(fn (Product $product) => $product->hidePrivatePricing());

            $now = now();
            $campaign = CampaignBanner::query()
                ->where('is_active', true)
                ->where(fn ($query) => $query->whereNull('starts_at')->orWhere('starts_at', '<=', $now))
                ->where(fn ($query) => $query->whereNull('ends_at')->orWhere('ends_at', '>=', $now))
                ->orderByDesc('updated_at')
                ->orderByDesc('id')
                ->first();

            return [
                'categories' => $categories,
                'brands' => $brands,
                'products' => $products->toArray(),
                'campaign' => $campaign,
            ];
        });

        return response()->json(['data' => $payload])
            ->header('Cache-Control', 'public, max-age=30, stale-while-revalidate=300');
    }

    public function categories(CatalogCacheService $cache): JsonResponse
    {
        $categories = $cache->remember('categories:v2', 300, fn () => Category::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['_id', 'name', 'icon', 'background_image', 'parent_id', 'sort_order'])
            ->toArray());

        return response()->json(['data' => $categories])
            ->header('Cache-Control', 'public, max-age=30, stale-while-revalidate=300');
    }

    public function productSnapshot(CatalogCacheService $cache, ProductCatalogService $catalog): JsonResponse
    {
        $payload = $cache->remember('products:snapshot:v1', 300, function () use ($catalog) {
            $products = Product::query()
                ->where('is_active', true)
                ->with(['category:_id,name,parent_id', 'brand:_id,name'])
                ->orderByDesc('updated_at')
                ->get();

            $catalog->attachInventory($products)
                ->each(fn (Product $product) => $product->hidePrivatePricing());

            $categoryGroups = [];
            foreach ($products as $product) {
                $categoryId = (string) ($product->category_id ?: 'uncategorized');
                $categoryGroups[$categoryId][] = $product;
            }

            return [
                'categories' => Category::query()
                    ->where('is_active', true)
                    ->orderBy('sort_order')
                    ->orderBy('name')
                    ->get(['_id', 'name', 'icon', 'background_image', 'parent_id', 'sort_order'])
                    ->toArray(),
                'products' => $products->toArray(),
                'productsByCategory' => collect($categoryGroups)
                    ->map(fn ($group) => collect($group)->map(fn (Product $product) => $product->toArray())->values())
                    ->toArray(),
            ];
        });

        return response()->json(['data' => $payload])
            ->header('Cache-Control', 'public, max-age=30, stale-while-revalidate=300');
    }

    public function brands(Request $request, CatalogCacheService $cache): JsonResponse
    {
        $categoryIds = collect(explode(',', (string) $request->query('category')))
            ->map(fn (string $categoryId) => trim($categoryId))
            ->filter()
            ->values()
            ->all();

        $cacheKey = 'brands:v2:' . sha1(implode(',', $categoryIds));
        $brands = $cache->remember($cacheKey, 300, fn () => Brand::query()
            ->where('is_active', true)
            ->when($categoryIds, function ($query) use ($categoryIds) {
                $query->whereHas('products', function ($products) use ($categoryIds) {
                    $products->where('is_active', true)
                        ->whereIn('category_id', $categoryIds);
                });
            })
            ->orderBy('name')
            ->get(['_id', 'name'])
            ->toArray());

        return response()->json(['brands' => $brands])
            ->header('Cache-Control', 'public, max-age=30, stale-while-revalidate=300');
    }

    public function products(Request $request, ProductCatalogService $catalog, CatalogCacheService $cache): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => ['sometimes', 'nullable', 'string'],
            'keyword' => ['sometimes', 'nullable', 'string', 'max:255'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);
        $categoryIds = collect(explode(',', (string) ($validated['category_id'] ?? '')))
            ->map(fn (string $categoryId) => trim($categoryId))
            ->filter()
            ->unique()
            ->values()
            ->all();

        if ($categoryIds !== []) {
            $existingCategoryIds = Category::query()
                ->whereIn('_id', $categoryIds)
                ->pluck('_id')
                ->map(fn ($id) => (string) $id)
                ->all();

            if (count($existingCategoryIds) !== count($categoryIds)) {
                throw ValidationException::withMessages([
                    'category_id' => ['একটি বা একাধিক ক্যাটাগরি পাওয়া যায়নি।'],
                ]);
            }
        }

        $page = (int) ($validated['page'] ?? 1);
        $keyword = trim((string) ($validated['keyword'] ?? ''));
        $cacheKey = 'products:v2:' . sha1(implode(',', $categoryIds) . '|' . $keyword . '|' . $page);

        $payload = $cache->remember($cacheKey, 60, function () use ($categoryIds, $keyword, $page, $catalog) {
            $products = Product::query()
                ->where('is_active', true)
                ->with(['category:_id,name', 'brand:_id,name'])
                ->when($categoryIds, function ($query) use ($categoryIds) {
                    if (count($categoryIds) === 1) {
                        $query->where('category_id', $categoryIds[0]);
                        return;
                    }

                    $query->whereIn('category_id', $categoryIds);
                })
                ->when($keyword !== '', function ($query) use ($keyword) {
                    $query->where(function ($products) use ($keyword) {
                        $products->where('name', 'like', "%{$keyword}%")
                            ->orWhere('description', 'like', "%{$keyword}%")
                            ->orWhere('sku', 'like', "%{$keyword}%");
                    });
                })
                ->latest()
                ->simplePaginate(24, ['*'], 'page', $page);

            $catalog->attachInventory($products->getCollection())
                ->each(fn (Product $product) => $product->hidePrivatePricing());

            return $products->toArray();
        });

        return response()->json($payload)
            ->header('Cache-Control', 'public, max-age=15, stale-while-revalidate=120');
    }

    public function showProduct(Product $product, ProductCatalogService $catalog): JsonResponse
    {
        abort_unless($product->is_active, 404);

        $product = $catalog->attachInventory(
            $product->newCollection([$product->load(['category:_id,name', 'brand:_id,name'])])
        )->first();
        $product->hidePrivatePricing();

        return response()->json(['data' => $product]);
    }

    public function addReview(Request $request, string $product, ProductCatalogService $catalog): JsonResponse
    {
        abort_unless($request->user()?->role === 'customer', 403);

        $validated = $request->validate([
            'comment' => ['required', 'string', 'max:2000'],
        ]);

        $product = Product::query()
            ->where('_id', $product)
            ->where('is_active', true)
            ->firstOrFail();
        $reviews = $product->reviews ?? [];
        $reviewId = (string) Str::uuid();
        $reviewCreatedAt = now();
        $review = [
            '_id' => $reviewId,
            'userId' => (string) $request->user()->getKey(),
            'name' => (string) $request->user()->name,
            'comment' => trim($validated['comment']),
            'createdAt' => $reviewCreatedAt->toIso8601String(),
        ];
        $reviews[] = $review;

        $product->reviews = $reviews;
        $product->reviews_count = count($reviews);
        $product->save();

        ProductReviewNotification::query()->create([
            'review_id' => $reviewId,
            'product_id' => (string) $product->getKey(),
            'product_name' => (string) $product->name,
            'customer_name' => (string) $request->user()->name,
            'comment' => $review['comment'],
            'review_created_at' => $reviewCreatedAt->toIso8601String(),
        ]);

        $freshProduct = $product->fresh()->load(['category:_id,name', 'brand:_id,name']);
        $presented = $catalog->attachInventory($freshProduct->newCollection([$freshProduct]))->first();
        $presented->hidePrivatePricing();
        $presentedProduct = $presented->toArray();
        $presentedProduct['reviewsCount'] = count($reviews);

        return response()->json($presentedProduct);
    }

    public function replyToReview(Request $request, string $product, string $review, ProductCatalogService $catalog): JsonResponse
    {
        abort_unless($request->user()?->role === 'admin', 403);

        $validated = $request->validate([
            'reply' => ['required', 'string', 'max:2000'],
        ]);

        $product = Product::query()->where('_id', $product)->firstOrFail();
        $reviews = $product->reviews ?? [];
        $reviewFound = false;

        foreach ($reviews as &$productReview) {
            if ((string) ($productReview['_id'] ?? '') !== $review) continue;

            $productReview['reply'] = [
                'name' => (string) $request->user()->name,
                'comment' => trim($validated['reply']),
                'createdAt' => now()->toIso8601String(),
            ];
            $reviewFound = true;
            break;
        }
        unset($productReview);

        abort_unless($reviewFound, 404, 'Product review not found.');
        $product->reviews = $reviews;
        $product->save();

        $freshProduct = $product->fresh()->load(['category:_id,name', 'brand:_id,name']);
        $presented = $catalog->attachInventory($freshProduct->newCollection([$freshProduct]))->first();
        $presented->hidePrivatePricing();
        $presentedProduct = $presented->toArray();
        $presentedProduct['reviewsCount'] = count($reviews);

        return response()->json($presentedProduct);
    }
}
