<?php

namespace App\Http\Controllers;

use App\Services\CouponService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerCouponController extends Controller
{
    public function validate(Request $request, CouponService $couponService): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40'],
            'subtotal' => ['required', 'numeric', 'min:0'],
        ]);
        $result = $couponService->validate($validated['code'], (float) $validated['subtotal']);
        $coupon = $result['coupon'];

        return response()->json([
            'data' => [
                'code' => $coupon->code,
                'discount_type' => $coupon->discount_type,
                'discount_value' => (float) $coupon->discount_value,
                'minimum_order' => (float) $coupon->minimum_order,
                'discount_amount' => $result['discount_amount'],
            ],
        ]);
    }
}
