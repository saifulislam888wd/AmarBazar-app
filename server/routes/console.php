<?php

use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment('Keep building something useful.');
})->purpose('Display an inspiring quote');
