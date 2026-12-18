<?php

namespace App\Services;

use App\Models\MarketingCoupon;
use Illuminate\Validation\ValidationException;

class CouponService
{
    public function validate(string $code, float $subtotal, bool $lockForUpdate = false): array
    {
        $query = MarketingCoupon::query()
            ->where('code', strtoupper(trim($code)))
            ->where('is_active', true);

        if ($lockForUpdate) {
            $query->lockForUpdate();
        }

        $coupon = $query->first();
        if (! $coupon) {
            throw ValidationException::withMessages(['coupon_code' => ['এই coupon code টি সঠিক নয় বা সক্রিয় নেই।']]);
        }

        if (($coupon->starts_at && $coupon->starts_at->isFuture())
            || ($coupon->ends_at && $coupon->ends_at->isPast())) {
            throw ValidationException::withMessages(['coupon_code' => ['এই coupon code-এর মেয়াদ নেই।']]);
        }

        if ($coupon->usage_limit !== null && $coupon->usage_count >= $coupon->usage_limit) {
            throw ValidationException::withMessages(['coupon_code' => ['এই coupon code-এর ব্যবহারসীমা শেষ।']]);
        }

        if ($subtotal < (float) $coupon->minimum_order) {
            throw ValidationException::withMessages([
                'coupon_code' => ['এই coupon-এর minimum order ৳'.number_format((float) $coupon->minimum_order, 2).'।'],
            ]);
        }

        $discount = $coupon->discount_type === 'percentage'
            ? $subtotal * min(100, (float) $coupon->discount_value) / 100
            : min($subtotal, (float) $coupon->discount_value);

        return [
            'coupon' => $coupon,
            'discount_amount' => round($discount, 2),
        ];
    }
}
