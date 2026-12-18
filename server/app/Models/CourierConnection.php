<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CourierConnection extends Model
{
    protected $fillable = ['provider', 'base_url', 'environment', 'api_key', 'api_secret', 'is_active'];

    protected $hidden = ['api_key', 'api_secret'];

    protected function casts(): array
    {
        return ['api_key' => 'encrypted', 'api_secret' => 'encrypted', 'is_active' => 'boolean'];
    }
}
