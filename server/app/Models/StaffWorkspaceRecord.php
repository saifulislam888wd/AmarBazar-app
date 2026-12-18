<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffWorkspaceRecord extends Model
{
    protected $fillable = ['module_key', 'title', 'employee_id', 'status', 'event_date', 'details'];

    protected function casts(): array
    {
        return ['event_date' => 'date'];
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'employee_id');
    }
}
