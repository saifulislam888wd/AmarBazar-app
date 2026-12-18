<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CmsBlogPost extends Model
{
    protected $fillable = ['title', 'slug', 'excerpt', 'content', 'cover_image', 'status', 'published_at'];

    protected function casts(): array
    {
        return ['published_at' => 'datetime'];
    }
}
