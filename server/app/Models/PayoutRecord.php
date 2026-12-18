<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PayoutRecord extends Model
{
    protected $fillable = ['payee_name', 'payee_type', 'reference', 'amount', 'payout_date', 'status', 'note'];

    protected function casts(): array
    {
        return ['amount' => 'decimal:2', 'payout_date' => 'date'];
    }
}
