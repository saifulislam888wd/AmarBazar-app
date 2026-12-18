<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FinancialTaxRule extends Model
{
    protected $fillable = ['name', 'jurisdiction', 'tax_type', 'rate', 'is_active'];

    protected function casts(): array
    {
        return ['rate' => 'decimal:2', 'is_active' => 'boolean'];
    }
}
