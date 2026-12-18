<?php

namespace App\Http\Controllers;

use App\Models\CmsBlogPost;
use App\Models\CmsPage;
use App\Models\MediaAsset;
use App\Models\ThemeSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CmsAdminController extends Controller
{
    public function pages(): JsonResponse { return response()->json(['data' => CmsPage::query()->latest()->get()]); }
    public function storePage(Request $request): JsonResponse { $page = CmsPage::query()->create($this->pageData($request)); return response()->json(['data' => $page], 201); }
    public function updatePage(Request $request, CmsPage $page): JsonResponse { $page->update($this->pageData($request, $page)); return response()->json(['data' => $page->refresh()]); }
    public function deletePage(CmsPage $page): JsonResponse { $page->delete(); return response()->json(['message' => 'CMS page deleted.']); }

    public function blogPosts(): JsonResponse { return response()->json(['data' => CmsBlogPost::query()->latest()->get()]); }
    public function storeBlogPost(Request $request): JsonResponse { $post = CmsBlogPost::query()->create($this->blogData($request)); return response()->json(['data' => $post], 201); }
    public function updateBlogPost(Request $request, CmsBlogPost $post): JsonResponse { $post->update($this->blogData($request, $post)); return response()->json(['data' => $post->refresh()]); }
    public function deleteBlogPost(CmsBlogPost $post): JsonResponse { $post->delete(); return response()->json(['message' => 'Blog post deleted.']); }

    public function mediaAssets(): JsonResponse { return response()->json(['data' => MediaAsset::query()->latest()->get()]); }
    public function storeMediaAsset(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:180'],
            'url' => ['required', 'url', 'max:2048'],
            'alt_text' => ['nullable', 'string', 'max:240'],
            'media_type' => ['sometimes', Rule::in(['image'])],
        ]);
        $asset = MediaAsset::query()->create($validated);
        return response()->json(['data' => $asset], 201);
    }
    public function deleteMediaAsset(MediaAsset $asset): JsonResponse { $asset->delete(); return response()->json(['message' => 'Media library entry removed.']); }

    public function themeSettings(): JsonResponse
    {
        $settings = ThemeSetting::query()->first() ?? new ThemeSetting();
        return response()->json(['data' => $settings]);
    }

    public function publicAnnouncement(): JsonResponse
    {
        $announcement = ThemeSetting::query()->value('announcement');

        return response()->json([
            'data' => $announcement ? ['announcement' => $announcement] : null,
        ]);
    }

    public function updateThemeSettings(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'brand_name' => ['required', 'string', 'max:120'],
            'primary_color' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'accent_color' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'logo_url' => ['nullable', 'url', 'max:2048'],
            'announcement' => ['nullable', 'string', 'max:320'],
            'homepage_layout' => ['required', Rule::in(['standard', 'compact', 'wide'])],
        ]);
        $settings = ThemeSetting::query()->first() ?? new ThemeSetting();
        $settings->fill($validated);
        $settings->save();
        return response()->json(['data' => $settings->refresh()]);
    }

    public function customerAudioAnnouncement(): JsonResponse
    {
        return app(CustomerAudioAnnouncementController::class)->index();
    }

    public function adminCustomerAudioAnnouncement(): JsonResponse
    {
        return app(CustomerAudioAnnouncementController::class)->adminIndex();
    }

    public function updateCustomerAudioAnnouncement(Request $request): JsonResponse
    {
        return app(CustomerAudioAnnouncementController::class)->store($request);
    }

    private function pageData(Request $request, ?CmsPage $page = null): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'slug' => ['required', 'alpha_dash', 'max:180', Rule::unique('cms_pages', 'slug')->ignore($page?->id)],
            'content' => ['nullable', 'string', 'max:100000'],
            'meta_description' => ['nullable', 'string', 'max:320'],
            'status' => ['required', Rule::in(['draft', 'published'])],
        ]);
    }

    private function blogData(Request $request, ?CmsBlogPost $post = null): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'slug' => ['required', 'alpha_dash', 'max:180', Rule::unique('cms_blog_posts', 'slug')->ignore($post?->id)],
            'excerpt' => ['nullable', 'string', 'max:2000'],
            'content' => ['nullable', 'string', 'max:100000'],
            'cover_image' => ['nullable', 'url', 'max:2048'],
            'status' => ['required', Rule::in(['draft', 'published'])],
            'published_at' => ['nullable', 'date'],
        ]);
    }
}
