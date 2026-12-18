<?php

namespace App\Http\Controllers;

use App\Models\AffiliatePartner;
use App\Models\MarketingCoupon;
use App\Models\MarketingFlashSale;
use App\Models\MarketingMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class MarketingAdminController extends Controller
{
    public function coupons(): JsonResponse { return response()->json(['data' => MarketingCoupon::query()->latest()->get()]); }
    public function storeCoupon(Request $request): JsonResponse { $coupon = MarketingCoupon::query()->create($this->couponData($request)); return response()->json(['data' => $coupon], 201); }
    public function updateCoupon(Request $request, MarketingCoupon $coupon): JsonResponse { $coupon->update($this->couponData($request, $coupon)); return response()->json(['data' => $coupon->refresh()]); }
    public function deleteCoupon(MarketingCoupon $coupon): JsonResponse { $coupon->delete(); return response()->json(['message' => 'Coupon deleted.']); }

    public function flashSales(): JsonResponse { return response()->json(['data' => MarketingFlashSale::query()->latest()->get()]); }
    public function storeFlashSale(Request $request): JsonResponse { $sale = MarketingFlashSale::query()->create($this->flashSaleData($request)); return response()->json(['data' => $sale], 201); }
    public function updateFlashSale(Request $request, MarketingFlashSale $sale): JsonResponse { $sale->update($this->flashSaleData($request)); return response()->json(['data' => $sale->refresh()]); }
    public function deleteFlashSale(MarketingFlashSale $sale): JsonResponse { $sale->delete(); return response()->json(['message' => 'Flash sale deleted.']); }

    public function messages(): JsonResponse { return response()->json(['data' => MarketingMessage::query()->latest()->get()]); }
    public function storeMessage(Request $request): JsonResponse { $message = MarketingMessage::query()->create($this->messageData($request)); return response()->json(['data' => $message], 201); }
    public function updateMessage(Request $request, MarketingMessage $message): JsonResponse { $message->update($this->messageData($request)); return response()->json(['data' => $message->refresh()]); }
    public function deleteMessage(MarketingMessage $message): JsonResponse { $message->delete(); return response()->json(['message' => 'Message draft deleted.']); }

    public function affiliates(): JsonResponse { return response()->json(['data' => AffiliatePartner::query()->latest()->get()]); }
    public function storeAffiliate(Request $request): JsonResponse { $partner = AffiliatePartner::query()->create($this->affiliateData($request)); return response()->json(['data' => $partner], 201); }
    public function updateAffiliate(Request $request, AffiliatePartner $partner): JsonResponse { $partner->update($this->affiliateData($request, $partner)); return response()->json(['data' => $partner->refresh()]); }
    public function deleteAffiliate(AffiliatePartner $partner): JsonResponse { $partner->delete(); return response()->json(['message' => 'Affiliate partner deleted.']); }

    private function couponData(Request $request, ?MarketingCoupon $coupon = null): array
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40', Rule::unique('marketing_coupons', 'code')->ignore($coupon?->id)],
            'discount_type' => ['required', Rule::in(['percentage', 'fixed'])],
            'discount_value' => ['required', 'numeric', 'min:0.01', 'max:1000000'],
            'minimum_order' => ['sometimes', 'numeric', 'min:0'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $validated['code'] = strtoupper(trim($validated['code']));
        return $validated;
    }

    private function flashSaleData(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'discount_label' => ['required', 'string', 'max:120'],
            'product_ids' => ['required', 'array', 'min:1'],
            'product_ids.*' => ['required', 'string', 'distinct', 'exists:products,_id'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }

    private function messageData(Request $request): array
    {
        $validated = $request->validate([
            'channel' => ['required', Rule::in(['email', 'sms'])],
            'title' => ['required', 'string', 'max:160'],
            'subject' => ['nullable', 'string', 'max:200'],
            'content' => ['required', 'string', 'max:10000'],
            'status' => ['sometimes', Rule::in(['draft', 'scheduled'])],
            'scheduled_at' => ['nullable', 'date'],
        ]);
        $validated['status'] ??= 'draft';
        return $validated;
    }

    private function affiliateData(Request $request, ?AffiliatePartner $partner = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'email' => ['required', 'email', 'max:255'],
            'code' => ['required', 'alpha_dash', 'max:40', Rule::unique('affiliate_partners', 'code')->ignore($partner?->id)],
            'commission_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }
}
