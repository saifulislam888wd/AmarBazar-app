<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CampaignBanner extends Model
{
    protected $fillable = [
        'title',
        'notice',
        'discount_text',
        'image_url',
        'media_type',
        'button_text',
        'action_link',
        'is_active',
        'starts_at',
        'ends_at',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }
}
