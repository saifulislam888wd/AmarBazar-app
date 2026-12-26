<?php

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment('Keep building something useful.');
})->purpose('Display an inspiring quote');

Schedule::command('catalog:export-snapshots')->everyFiveMinutes();
