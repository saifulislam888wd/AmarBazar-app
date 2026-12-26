<?php

namespace App\Providers;

use App\Models\ProductInventory;
use App\Models\Product;
use App\Models\Category;
use App\Models\Brand;
use App\Models\CampaignBanner;
use App\Models\GiftOffer;
use App\Observers\ProductInventoryObserver;
use App\Services\CatalogCacheService;
use App\Services\StaticCatalogSnapshotService;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;
use SocialiteProviders\Manager\SocialiteWasCalled;
use SocialiteProviders\Microsoft\Provider as MicrosoftProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        ProductInventory::observe(ProductInventoryObserver::class);

        $invalidateCatalog = function (): void {
            app(CatalogCacheService::class)->invalidate();
            app(StaticCatalogSnapshotService::class)->export();
        };

        Product::created($invalidateCatalog);
        Product::updated($invalidateCatalog);
        Product::deleted($invalidateCatalog);
        Category::created($invalidateCatalog);
        Category::updated($invalidateCatalog);
        Category::deleted($invalidateCatalog);
        Brand::created($invalidateCatalog);
        Brand::updated($invalidateCatalog);
        Brand::deleted($invalidateCatalog);
        CampaignBanner::created($invalidateCatalog);
        CampaignBanner::updated($invalidateCatalog);
        CampaignBanner::deleted($invalidateCatalog);
        GiftOffer::created($invalidateCatalog);
        GiftOffer::updated($invalidateCatalog);
        GiftOffer::deleted($invalidateCatalog);
        ProductInventory::created($invalidateCatalog);
        ProductInventory::updated($invalidateCatalog);
        ProductInventory::deleted($invalidateCatalog);

        Event::listen(function (SocialiteWasCalled $event): void {
            $event->extendSocialite('microsoft', MicrosoftProvider::class);
        });
    }
}
