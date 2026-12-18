<?php

namespace App\Http\Controllers;

use App\Models\CampaignBanner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CampaignBannerController extends Controller
{
    public function index(): JsonResponse
    {
        $now = now();
        $banner = CampaignBanner::query()
            ->where('is_active', true)
            ->where(fn ($query) => $query->whereNull('starts_at')->orWhere('starts_at', '<=', $now))
            ->where(fn ($query) => $query->whereNull('ends_at')->orWhere('ends_at', '>=', $now))
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->first();

        return response()->json(['data' => $banner]);
    }

    public function adminIndex(): JsonResponse
    {
        return response()->json(['data' => CampaignBanner::query()->latest()->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $banner = CampaignBanner::query()->create($this->validated($request));

        return response()->json(['data' => $banner], 201);
    }

    public function update(Request $request, CampaignBanner $banner): JsonResponse
    {
        $banner->update($this->validated($request));

        return response()->json(['data' => $banner->refresh()]);
    }

    public function destroy(CampaignBanner $banner): JsonResponse
    {
        $banner->delete();

        return response()->json(['message' => 'Campaign banner deleted.']);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'notice' => ['nullable', 'string', 'max:1000'],
            'discount_text' => ['nullable', 'string', 'max:160'],
            'image_url' => ['required', 'url', 'max:2048'],
            'media_type' => ['sometimes', 'in:image,video'],
            'button_text' => ['nullable', 'string', 'max:60'],
            'action_link' => ['nullable', 'string', 'max:500'],
            'is_active' => ['sometimes', 'boolean'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
        ]);
    }
}
