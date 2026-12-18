<?php

namespace App\Models;

use Illuminate\Support\Str;
use Illuminate\Database\Eloquent\Model;

class AdminSidebarItem extends Model
{
    protected $table = 'admin_sidebar_items';

    protected $primaryKey = '_id';

    protected $keyType = 'string';

    public $incrementing = false;

    protected $fillable = ['_id', 'name', 'icon', 'parent_id'];

    protected static function booted(): void
    {
        static::creating(function (self $item): void {
            if (! $item->getKey()) {
                $item->setAttribute('_id', (string) Str::uuid());
            }
        });
    }
}
