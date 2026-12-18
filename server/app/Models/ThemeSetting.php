<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ThemeSetting extends Model
{
    protected $fillable = [
        'brand_name',
        'primary_color',
        'accent_color',
        'logo_url',
        'announcement',
        'homepage_layout',
        'customer_audio_path',
        'customer_audio_filename',
        'customer_audio_active',
    ];

    protected function casts(): array
    {
        return [
            'customer_audio_active' => 'boolean',
        ];
    }
}
