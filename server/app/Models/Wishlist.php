<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Wishlist extends Model
{
    protected $table = 'wishlists';

    protected $fillable = ['session_id', 'product_ids'];

    protected function casts(): array
    {
        return ['product_ids' => 'array'];
    }
}
