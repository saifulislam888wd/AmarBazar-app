<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CustomerAudioAnnouncement extends Model
{
    protected $fillable = ['file_path', 'filename', 'is_active', 'sort_order'];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
