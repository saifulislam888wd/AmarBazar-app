<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['title', 'description', 'slots', 'is_active'])]
class EmployeePosition extends Model
{
    protected function casts(): array
    {
        return [
            'slots' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function employees(): HasMany
    {
        return $this->hasMany(User::class, 'employee_position_id');
    }
}
