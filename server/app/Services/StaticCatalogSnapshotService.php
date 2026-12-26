<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Product;
use App\Models\GiftOffer;
use Illuminate\Support\Facades\File;

class StaticCatalogSnapshotService
{
    public function __construct(
        private readonly ProductCatalogService $catalog,
    ) {}

    public function export(): array
    {
        $categories = Category::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['_id', 'name', 'description', 'icon', 'background_image', 'parent_id', 'sort_order', 'is_active'])
            ->toArray();

        $products = Product::query()
            ->where('is_active', true)
            ->with(['category:_id,name,parent_id', 'brand:_id,name'])
            ->orderByDesc('updated_at')
            ->get();

        $this->catalog
            ->attachInventory($products)
            ->each(fn (Product $product) => $product->hidePrivatePricing());

        $productRows = $products->toArray();
        $productsByCategory = [];

        foreach ($productRows as $product) {
            $categoryId = (string) ($product['category_id'] ?? 'uncategorized');
            $productsByCategory[$categoryId][] = $product;
        }

        $snapshot = [
            'exportedAt' => now()->toIso8601String(),
            'categories' => $categories,
            'products' => $productRows,
            'productsByCategory' => $productsByCategory,
        ];

        $directory = public_path('catalog-snapshots');
        File::ensureDirectoryExists($directory);
        $this->writeJsonAtomically($directory.'/categories.json', ['exportedAt' => $snapshot['exportedAt'], 'categories' => $categories]);
        $this->writeJsonAtomically($directory.'/products.json', $snapshot);

        $gifts = GiftOffer::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderByDesc('created_at')
            ->get()
            ->map(function (GiftOffer $gift): array {
                $reviews = $gift->reviews ?? [];
                $rating = count($reviews) > 0
                    ? array_sum(array_map(fn (array $review) => (int) ($review['rating'] ?? 0), $reviews)) / count($reviews)
                    : 0;
                return [
                    '_id' => (string) $gift->getKey(),
                    'title' => (string) ($gift->title ?? ''),
                    'description' => (string) ($gift->description ?? ''),
                    'specifications' => $gift->specifications ?? [],
                    'price' => $gift->price,
                    'stock' => (int) ($gift->stock ?? 0),
                    'image' => (string) ($gift->image ?? ''),
                    'gallery' => $gift->gallery ?? [],
                    'isActive' => (bool) $gift->is_active,
                    'rating' => round($rating, 1),
                    'reviewsCount' => count($reviews),
                    'reviews' => $reviews,
                    'sortOrder' => (int) ($gift->sort_order ?? 0),
                    'createdAt' => $gift->created_at?->toIso8601String(),
                    'updatedAt' => $gift->updated_at?->toIso8601String(),
                ];
            })
            ->values()
            ->toArray();

        $this->writeJsonAtomically($directory.'/gifts.json', [
            'exportedAt' => $snapshot['exportedAt'],
            'gifts' => $gifts,
        ]);

        return $snapshot;
    }

    private function writeJsonAtomically(string $path, array $payload): void
    {
        $temporaryPath = $path.'.tmp';
        $json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);

        if ($json === false) {
            throw new \RuntimeException('Catalog snapshot JSON could not be encoded.');
        }

        File::put($temporaryPath, $json);
        if (! @rename($temporaryPath, $path)) {
            File::delete($temporaryPath);
            throw new \RuntimeException('Catalog snapshot JSON could not be published.');
        }
    }
}
