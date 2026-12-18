<?php

namespace App\Http\Controllers;

use App\Models\CourierConnection;
use App\Models\DeliveryAgent;
use App\Models\ShippingZone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ShippingAdminController extends Controller
{
    public function zones(): JsonResponse { return response()->json(['data' => ShippingZone::query()->orderBy('city')->orderBy('name')->get()]); }
    public function storeZone(Request $request): JsonResponse { $zone = ShippingZone::query()->create($this->zoneData($request)); return response()->json(['data' => $zone], 201); }
    public function updateZone(Request $request, ShippingZone $zone): JsonResponse { $zone->update($this->zoneData($request)); return response()->json(['data' => $zone->refresh()]); }
    public function deleteZone(ShippingZone $zone): JsonResponse
    {
        if (DeliveryAgent::query()->whereJsonContains('zone_ids', (int) $zone->id)->exists()) {
            return response()->json(['message' => 'Remove this zone from assigned delivery agents first.'], 422);
        }
        $zone->delete();
        return response()->json(['message' => 'Shipping zone deleted.']);
    }

    public function couriers(): JsonResponse { return response()->json(['data' => CourierConnection::query()->orderBy('provider')->get()->map(fn (CourierConnection $courier) => $this->presentCourier($courier))]); }
    public function storeCourier(Request $request): JsonResponse { $courier = CourierConnection::query()->create($this->courierData($request)); return response()->json(['data' => $this->presentCourier($courier)], 201); }
    public function updateCourier(Request $request, CourierConnection $courier): JsonResponse
    {
        $data = $this->courierData($request, $courier);
        if (blank($data['api_key'] ?? null)) unset($data['api_key']);
        if (blank($data['api_secret'] ?? null)) unset($data['api_secret']);
        $courier->update($data);
        return response()->json(['data' => $this->presentCourier($courier->refresh())]);
    }
    public function deleteCourier(CourierConnection $courier): JsonResponse { $courier->delete(); return response()->json(['message' => 'Courier connection removed.']); }

    public function agents(): JsonResponse { return response()->json(['data' => DeliveryAgent::query()->latest()->get()]); }
    public function storeAgent(Request $request): JsonResponse { $agent = DeliveryAgent::query()->create($this->agentData($request)); return response()->json(['data' => $agent], 201); }
    public function updateAgent(Request $request, DeliveryAgent $agent): JsonResponse { $agent->update($this->agentData($request)); return response()->json(['data' => $agent->refresh()]); }
    public function deleteAgent(DeliveryAgent $agent): JsonResponse { $agent->delete(); return response()->json(['message' => 'Delivery agent deleted.']); }

    private function zoneData(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'city' => ['required', 'string', 'max:120'],
            'area' => ['nullable', 'string', 'max:160'],
            'delivery_fee' => ['required', 'numeric', 'min:0', 'max:999999'],
            'estimated_days' => ['required', 'integer', 'min:0', 'max:90'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }

    private function courierData(Request $request, ?CourierConnection $courier = null): array
    {
        return $request->validate([
            'provider' => ['required', 'string', 'max:80', Rule::unique('courier_connections', 'provider')->ignore($courier?->id)],
            'base_url' => ['nullable', 'url', 'max:2048'],
            'environment' => ['required', Rule::in(['sandbox', 'production'])],
            'api_key' => ['nullable', 'string', 'max:4000'],
            'api_secret' => ['nullable', 'string', 'max:4000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }

    private function agentData(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'phone' => ['required', 'string', 'max:32'],
            'email' => ['nullable', 'email', 'max:255'],
            'vehicle_type' => ['nullable', 'string', 'max:40'],
            'zone_ids' => ['sometimes', 'array'],
            'zone_ids.*' => ['integer', 'distinct', 'exists:shipping_zones,id'],
            'status' => ['required', Rule::in(['available', 'on_delivery', 'inactive'])],
        ]);
    }

    private function presentCourier(CourierConnection $courier): array
    {
        return [
            'id' => $courier->id,
            'provider' => $courier->provider,
            'base_url' => $courier->base_url,
            'environment' => $courier->environment,
            'is_active' => $courier->is_active,
            'has_credentials' => filled($courier->api_key) || filled($courier->api_secret),
        ];
    }
}
