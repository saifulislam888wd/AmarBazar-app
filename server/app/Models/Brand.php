<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Brand extends Model
{
    protected $table = 'brands';

    protected $primaryKey = '_id';

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = ['_id', 'name', 'description', 'is_active'];

    protected static function booted(): void
    {
        static::creating(function (self $brand) {
            if (! $brand->getKey()) {
                $brand->setAttribute('_id', (string) Str::uuid());
            }
            if ($brand->is_active === null) {
                $brand->is_active = true;
            }
        });
    }

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class, 'brand_id', '_id');
    }
}
