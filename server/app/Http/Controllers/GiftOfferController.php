<?php

namespace App\Http\Controllers;

use App\Models\GiftOffer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class GiftOfferController extends Controller
{
    public function index(): JsonResponse
    {
        $gifts = GiftOffer::query()
            ->where('is_active', true)
            ->get()
            ->sortBy([
                ['sort_order', 'asc'],
                ['created_at', 'desc'],
            ])
            ->map(fn (GiftOffer $gift) => $this->present($gift))
            ->values();

        return response()->json($gifts);
    }

    public function adminIndex(): JsonResponse
    {
        $this->ensureAdmin(request());

        $gifts = GiftOffer::query()
            ->get()
            ->sortBy([
                ['sort_order', 'asc'],
                ['created_at', 'desc'],
            ])
            ->map(fn (GiftOffer $gift) => $this->present($gift))
            ->values();

        return response()->json($gifts);
    }

    public function store(Request $request): JsonResponse
    {
        $this->ensureAdmin($request);
        $validated = $request->validate($this->rules());
        $gift = GiftOffer::query()->create($this->attributes($validated));

        return response()->json($this->present($gift), 201);
    }

    public function update(Request $request, string $gift): JsonResponse
    {
        $this->ensureAdmin($request);
        $gift = GiftOffer::query()->where('_id', $gift)->firstOrFail();
        $validated = $request->validate($this->rules(false));
        $gift->fill($this->attributes($validated));
        $gift->save();

        return response()->json($this->present($gift->fresh()));
    }

    public function destroy(Request $request, string $gift): JsonResponse
    {
        $this->ensureAdmin($request);
        GiftOffer::query()->where('_id', $gift)->firstOrFail()->delete();

        return response()->json(['message' => 'Gift offer deleted.']);
    }

    public function reorder(Request $request): JsonResponse
    {
        $this->ensureAdmin($request);
        $validated = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['required', 'string', 'distinct'],
        ]);
        $gifts = GiftOffer::query()->whereIn('_id', $validated['ids'])->get()->keyBy('_id');

        if ($gifts->count() !== count($validated['ids'])) {
            return response()->json(['message' => 'One or more gift offers were not found.'], 422);
        }

        foreach ($validated['ids'] as $index => $id) {
            $gift = $gifts->get($id);
            $gift->sort_order = $index;
            $gift->save();
        }

        return response()->json(['message' => 'Gift offers reordered.']);
    }

    public function addReview(Request $request, string $gift): JsonResponse
    {
        abort_unless($request->user()?->role === 'customer', 403);
        $validated = $request->validate([
            'rating' => ['required', 'integer', 'between:1,5'],
            'comment' => ['required', 'string', 'max:2000'],
        ]);
        $gift = GiftOffer::query()->where('_id', $gift)->where('is_active', true)->firstOrFail();
        $reviews = $gift->reviews ?? [];
        $reviews[] = [
            '_id' => (string) Str::uuid(),
            'userId' => (string) $request->user()->getKey(),
            'name' => (string) $request->user()->name,
            'rating' => (int) $validated['rating'],
            'comment' => trim($validated['comment']),
            'createdAt' => now()->toIso8601String(),
        ];
        $gift->reviews = $reviews;
        $gift->save();

        return response()->json($this->present($gift->fresh()));
    }

    private function rules(bool $creating = true): array
    {
        $required = $creating ? 'required' : 'sometimes';

        return [
            'title' => [$required, 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string', 'max:10000'],
            'specifications' => ['sometimes', 'array'],
            'specifications.*.label' => ['required_with:specifications', 'string', 'max:255'],
            'specifications.*.value' => ['required_with:specifications', 'string', 'max:2000'],
            'price' => [$required, 'numeric', 'min:0'],
            'stock' => [$required, 'integer', 'min:0'],
            'image' => [$required, 'string', 'max:2048'],
            'gallery' => ['sometimes', 'array'],
            'gallery.*.url' => ['required_with:gallery', 'string', 'max:2048'],
            'gallery.*.type' => ['required_with:gallery', 'string', 'in:image,video,audio'],
            'isActive' => ['sometimes', 'boolean'],
        ];
    }

    private function attributes(array $validated): array
    {
        if (array_key_exists('isActive', $validated)) {
            $validated['is_active'] = $validated['isActive'];
            unset($validated['isActive']);
        }

        return $validated;
    }

    private function ensureAdmin(Request $request): void
    {
        abort_unless($request->user()?->role === 'admin', 403);
    }

    private function present(GiftOffer $gift): array
    {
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
    }
}
