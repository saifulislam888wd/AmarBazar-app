<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class GenerateCatalogThumbnails extends Command
{
    protected $signature = 'catalog:generate-thumbnails';

    protected $description = 'Generate small WebP thumbnails for existing catalog images.';

    public function handle(): int
    {
        if (! extension_loaded('gd') || ! function_exists('imagewebp')) {
            $this->error('The GD extension with WebP support is required.');

            return self::FAILURE;
        }

        $disk = Storage::disk('public');
        $files = $disk->allFiles('catalog');
        $created = 0;
        $skipped = 0;
        $failed = 0;

        foreach ($files as $path) {
            if (str_starts_with($path, 'catalog/thumbnails/')) {
                continue;
            }

            $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));
            if (! in_array($extension, ['jpg', 'jpeg', 'png', 'webp', 'avif'], true)) {
                continue;
            }

            $thumbnailPath = 'catalog/thumbnails/'.pathinfo($path, PATHINFO_FILENAME).'.webp';
            if ($disk->exists($thumbnailPath) && $disk->lastModified($thumbnailPath) >= $disk->lastModified($path)) {
                $skipped++;
                continue;
            }

            $source = @imagecreatefromstring($disk->get($path));
            if ($source === false) {
                $failed++;
                continue;
            }

            $sourceWidth = imagesx($source);
            $sourceHeight = imagesy($source);
            $scale = min(1, 640 / max($sourceWidth, $sourceHeight));
            $width = max(1, (int) round($sourceWidth * $scale));
            $height = max(1, (int) round($sourceHeight * $scale));
            $thumbnail = imagecreatetruecolor($width, $height);
            imagealphablending($thumbnail, false);
            imagesavealpha($thumbnail, true);
            $transparent = imagecolorallocatealpha($thumbnail, 255, 255, 255, 127);
            imagefill($thumbnail, 0, 0, $transparent);
            imagecopyresampled($thumbnail, $source, 0, 0, 0, 0, $width, $height, $sourceWidth, $sourceHeight);

            ob_start();
            $encoded = imagewebp($thumbnail, null, 78);
            $contents = ob_get_clean();
            imagedestroy($source);
            imagedestroy($thumbnail);

            if (! $encoded || ! is_string($contents) || ! $disk->put($thumbnailPath, $contents)) {
                $failed++;
                continue;
            }

            $created++;
        }

        $this->info("Created {$created} thumbnails; skipped {$skipped}; failed {$failed}.");

        return $failed > 0 ? self::FAILURE : self::SUCCESS;
    }
}
