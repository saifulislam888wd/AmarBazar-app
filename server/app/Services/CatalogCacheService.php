<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;

class CatalogCacheService
{
    private const VERSION_KEY = 'catalog:version';

    public function version(): int
    {
        return (int) Cache::rememberForever(self::VERSION_KEY, fn () => 1);
    }

    public function remember(string $key, int $seconds, callable $callback): mixed
    {
        return Cache::remember("catalog:v{$this->version()}:{$key}", $seconds, $callback);
    }

    public function invalidate(): void
    {
        Cache::increment(self::VERSION_KEY);
    }
}
