<?php

namespace App\Console\Commands;

use App\Services\StaticCatalogSnapshotService;
use Illuminate\Console\Command;

class ExportCatalogSnapshots extends Command
{
    protected $signature = 'catalog:export-snapshots';
    protected $description = 'Export database categories and products into static JSON snapshot files.';

    public function handle(StaticCatalogSnapshotService $snapshots): int
    {
        $snapshot = $snapshots->export();

        $this->info('Catalog JSON snapshots exported.');
        $this->line('Categories: '.(int) ($snapshot['categoryCount'] ?? 0));
        $this->line('Products: '.count($snapshot['products']));

        return self::SUCCESS;
    }
}
