<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'applicant_name', 'email', 'phone', 'nid_number', 'date_of_birth', 'gender', 'address',
    'applied_position', 'education', 'experience_years', 'skills', 'resume_url', 'cover_letter', 'status',
])]
class CircularApplication extends Model
{
    protected function casts(): array
    {
        return ['date_of_birth' => 'date', 'experience_years' => 'integer'];
    }
}
