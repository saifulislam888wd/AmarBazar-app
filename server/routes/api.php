<?php

use App\Http\Controllers\AdminManagementController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CampaignBannerController;
use App\Http\Controllers\CatalogController;
use App\Http\Controllers\CmsAdminController;
use App\Http\Controllers\CustomerAudioAnnouncementController;
use App\Http\Controllers\CustomerCouponController;
use App\Http\Controllers\CustomerOrderController;
use App\Http\Controllers\GiftOfferController;
use App\Http\Controllers\TranslationController;
use App\Http\Controllers\WishlistController;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

Route::get('/health', fn () => response()->json(['status' => 'ok']));

Route::get('/storage/{path}', function (string $path) {
    $disk = Storage::disk('public');
    if (! $disk->exists($path)) {
        abort(404);
    }

    $absolutePath = $disk->path($path);
    $mimeType = $disk->mimeType($path) ?: 'application/octet-stream';

    return response()->file($absolutePath, [
        'Content-Type' => $mimeType,
        'Access-Control-Allow-Origin' => '*',
        'Cache-Control' => 'public, max-age=86400',
    ]);
})->where('path', '.*');

// Customer authentication
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/google-auth', [AuthController::class, 'googleLogin'])->middleware('throttle:10,1');
Route::post('/coupons/validate', [CustomerCouponController::class, 'validate'])->middleware('throttle:30,1');
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/customer/profile', [AuthController::class, 'profile']);
    Route::patch('/customer/profile/shipping-address', [AuthController::class, 'updateShippingAddress']);
    Route::post('/customer/profile/photo', [AuthController::class, 'updateProfilePhoto']);
});
Route::middleware('auth:sanctum')->prefix('customer/orders')->group(function () {
    Route::get('/', [CustomerOrderController::class, 'index']);
    Route::post('/', [CustomerOrderController::class, 'store']);
    Route::get('/{order}', [CustomerOrderController::class, 'show']);
    Route::post('/{order}/received', [CustomerOrderController::class, 'confirmReceived']);
});

Route::get('/catalog/brands', [CatalogController::class, 'brands']);
Route::get('/catalog/categories', [CatalogController::class, 'categories']);
Route::get('/catalog/products-snapshot.json', [CatalogController::class, 'productSnapshot']);
Route::get('/catalog/bootstrap', [CatalogController::class, 'bootstrap']);
Route::get('/catalog/products', [CatalogController::class, 'products']);
Route::get('/catalog/products/{product}', [CatalogController::class, 'showProduct']);
Route::get('/campaign-banners', [CampaignBannerController::class, 'index']);
Route::get('/gifts', [GiftOfferController::class, 'index']);
Route::post('/gifts/{gift}/reviews', [GiftOfferController::class, 'addReview'])->middleware('auth:sanctum');
Route::get('/customer-audio-announcement', [CustomerAudioAnnouncementController::class, 'index']);
Route::get('/storefront/announcement', [CmsAdminController::class, 'publicAnnouncement']);
Route::post('/products/{product}/reviews', [CatalogController::class, 'addReview'])->middleware('auth:sanctum');
Route::post('/translate', [TranslationController::class, 'translate'])->middleware('throttle:60,1');
Route::get('/wishlist/{sessionId}', [WishlistController::class, 'show']);
Route::post('/wishlist/{sessionId}', [WishlistController::class, 'toggle']);

Route::prefix(config('management.api_prefix').'/auth')
    ->middleware('management.ip')
    ->group(function () {
        Route::get('/gateway', [AuthController::class, 'managementGateway']);
        Route::post('/login', [AuthController::class, 'managementLogin'])->middleware('throttle:10,1');
        Route::post('/microsoft/exchange', [AuthController::class, 'exchangeMicrosoftGrant'])->middleware('throttle:10,1');
        Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
    });

Route::prefix(config('management.api_prefix').'/admin')
    ->middleware(['management.ip', 'auth:sanctum', 'role:admin'])
    ->group(function () {
        Route::get('/categories', [AdminManagementController::class, 'categories']);
        Route::post('/categories', [AdminManagementController::class, 'storeCategory']);
        Route::put('/categories/sync', [AdminManagementController::class, 'syncCategories']);
        Route::put('/categories/reorder', [AdminManagementController::class, 'reorderCategories']);
        Route::put('/categories/{category}', [AdminManagementController::class, 'updateCategory']);
        Route::delete('/categories/{category}', [AdminManagementController::class, 'destroyCategory']);
        Route::get('/product-review-notifications', [AdminManagementController::class, 'productReviewNotifications']);
        Route::get('/product-stock-notifications', [AdminManagementController::class, 'productStockNotifications']);
        Route::get('/products', [AdminManagementController::class, 'products']);
        Route::post('/products', [AdminManagementController::class, 'storeProduct']);
        Route::post('/uploads', [AdminManagementController::class, 'uploadImage']);
        Route::post('/uploads/product-media', [AdminManagementController::class, 'uploadProductMedia']);
        Route::get('/products/{product}', [AdminManagementController::class, 'showProduct']);
        Route::put('/products/{product}', [AdminManagementController::class, 'updateProduct']);
        Route::delete('/products/{product}', [AdminManagementController::class, 'destroyProduct']);
        Route::patch('/products/{product}/reviews/{review}/reply', [CatalogController::class, 'replyToReview']);
        Route::get('/campaign-banners', [CampaignBannerController::class, 'adminIndex']);
        Route::post('/campaign-banners', [CampaignBannerController::class, 'store']);
        Route::put('/campaign-banners/{banner}', [CampaignBannerController::class, 'update']);
        Route::delete('/campaign-banners/{banner}', [CampaignBannerController::class, 'destroy']);
        Route::get('/gifts', [GiftOfferController::class, 'adminIndex']);
        Route::post('/gifts', [GiftOfferController::class, 'store']);
        Route::put('/gifts/reorder', [GiftOfferController::class, 'reorder']);
        Route::put('/gifts/{gift}', [GiftOfferController::class, 'update']);
        Route::delete('/gifts/{gift}', [GiftOfferController::class, 'destroy']);
        Route::get('/customer-audio-announcement', [CustomerAudioAnnouncementController::class, 'adminIndex']);
        Route::post('/customer-audio-announcement', [CustomerAudioAnnouncementController::class, 'store']);
        Route::put('/customer-audio-announcement/reorder', [CustomerAudioAnnouncementController::class, 'reorder']);
        Route::put('/customer-audio-announcement/{announcement}', [CustomerAudioAnnouncementController::class, 'update']);
        Route::delete('/customer-audio-announcement/{announcement}', [CustomerAudioAnnouncementController::class, 'destroy']);
        Route::prefix('cms')->group(function () {
            Route::get('/pages', [CmsAdminController::class, 'pages']);
            Route::post('/pages', [CmsAdminController::class, 'storePage']);
            Route::put('/pages/{page}', [CmsAdminController::class, 'updatePage']);
            Route::delete('/pages/{page}', [CmsAdminController::class, 'deletePage']);
            Route::get('/blog-posts', [CmsAdminController::class, 'blogPosts']);
            Route::post('/blog-posts', [CmsAdminController::class, 'storeBlogPost']);
            Route::put('/blog-posts/{post}', [CmsAdminController::class, 'updateBlogPost']);
            Route::delete('/blog-posts/{post}', [CmsAdminController::class, 'deleteBlogPost']);
            Route::get('/media-assets', [CmsAdminController::class, 'mediaAssets']);
            Route::post('/media-assets', [CmsAdminController::class, 'storeMediaAsset']);
            Route::delete('/media-assets/{asset}', [CmsAdminController::class, 'deleteMediaAsset']);
            Route::get('/theme-settings', [CmsAdminController::class, 'themeSettings']);
            Route::put('/theme-settings', [CmsAdminController::class, 'updateThemeSettings']);
        });
        Route::get('/brands', [AdminManagementController::class, 'brands']);
        Route::post('/brands', [AdminManagementController::class, 'storeBrand']);
        Route::put('/brands/{brand}', [AdminManagementController::class, 'updateBrand']);
        Route::delete('/brands/{brand}', [AdminManagementController::class, 'destroyBrand']);
    });
