<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminVendorController extends Controller
{
    public function approvedVendors(): JsonResponse
    {
        return response()->json(['data' => $this->approvedSellers()]);
    }

    public function stores(): JsonResponse
    {
        return response()->json(['data' => $this->approvedSellers()]);
    }

    public function updateStore(Request $request, User $seller): JsonResponse
    {
        abort_unless($seller->role === 'seller' && $seller->seller_status === 'approved', 404);
        $validated = $request->validate([
            'store_name' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:2000'],
            'support_email' => ['nullable', 'email', 'max:255'],
            'support_phone' => ['nullable', 'string', 'max:32'],
            'is_active' => ['required', 'boolean'],
        ]);
        $seller->vendorProfile()->updateOrCreate([], $validated);

        return response()->json(['data' => $this->presentSeller($seller->refresh()->load('vendorProfile'))]);
    }

    public function commissions(): JsonResponse
    {
        return response()->json(['data' => $this->approvedSellers()]);
    }

    public function updateCommission(Request $request, User $seller): JsonResponse
    {
        abort_unless($seller->role === 'seller' && $seller->seller_status === 'approved', 404);
        $validated = $request->validate([
            'commission_rate' => ['required', 'numeric', 'min:0', 'max:100'],
        ]);
        $seller->vendorProfile()->updateOrCreate([], [
            'store_name' => $seller->vendorProfile?->store_name ?: $seller->name,
            ...$validated,
        ]);

        return response()->json(['data' => $this->presentSeller($seller->refresh()->load('vendorProfile'))]);
    }

    private function approvedSellers(): array
    {
        return User::query()
            ->where('role', 'seller')
            ->where('seller_status', 'approved')
            ->with('vendorProfile')
            ->latest()
            ->get()
            ->map(fn (User $seller) => $this->presentSeller($seller))
            ->all();
    }

    private function presentSeller(User $seller): array
    {
        $profile = $seller->vendorProfile;
        return [
            'id' => $seller->id,
            'name' => $seller->name,
            'username' => $seller->username,
            'email' => $seller->email,
            'phone' => $seller->phone,
            'seller_status' => $seller->seller_status,
            'created_at' => $seller->created_at,
            'store_name' => $profile?->store_name ?: $seller->name,
            'description' => $profile?->description,
            'support_email' => $profile?->support_email ?: $seller->email,
            'support_phone' => $profile?->support_phone ?: $seller->phone,
            'commission_rate' => $profile?->commission_rate ?? 5,
            'is_active' => $profile?->is_active ?? true,
        ];
    }
}
