<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['name', 'nid_number', 'date_of_birth', 'address', 'username', 'email', 'password', 'employee_type', 'office_layer_id', 'employee_position_id', 'status'])]
#[Hidden(['password'])]
class EmployeeApplication extends Model
{
    protected function casts(): array
    {
        return [
            'password' => 'hashed',
        ];
    }
}
