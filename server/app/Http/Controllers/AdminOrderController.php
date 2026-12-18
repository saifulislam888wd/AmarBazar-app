<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\ProductInventory;
use App\Models\User;
use App\Services\OrderStatusService;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdminOrderController extends Controller
{
    public function destroy(Order $order): JsonResponse
    {
        DB::transaction(function () use ($order): void {
            $items = $order->items()->lockForUpdate()->get();
            if ($order->status !== 'cancelled') {
                foreach ($items as $item) {
                    if ($item->product_id === null) {
                        continue;
                    }

                    ProductInventory::query()
                        ->where('product_id', (string) $item->product_id)
                        ->lockForUpdate()
                        ->increment('stock', (int) $item->quantity);
                }
            }

            $order->delete();
        });

        return response()->json(['message' => 'Order deleted successfully.']);
    }

    public function index(): JsonResponse
    {
        return response()->json(Order::query()
            ->with(['user:id,name,email,phone', 'assignedEmployee:id,name', 'items'])
            ->latest()
            ->paginate(20));
    }

    public function show(Order $order): JsonResponse
    {
        return response()->json([
            'data' => $order->load(['user:id,name,email,phone', 'assignedEmployee:id,name', 'items']),
        ]);
    }

    public function assignEmployee(Request $request, Order $order): JsonResponse
    {
        $employeeId = $request->input('assigned_employee_id');
        if (is_int($employeeId) || (is_string($employeeId) && ctype_digit($employeeId))) {
            $request->merge(['assigned_employee_id' => (string) $employeeId]);
        }

        $validated = $request->validate([
            'assigned_employee_id' => [
                'present',
                'nullable',
                'bail',
                'integer',
                function (string $attribute, mixed $value, Closure $fail): void {
                    $isEligible = User::query()
                        ->whereKey($value)
                        ->where('role', 'employee')
                        ->where('employee_type', 'orders')
                        ->exists();

                    if (! $isEligible) {
                        $fail('নির্বাচিত কর্মকর্তার order management permission নেই।');
                    }
                },
            ],
        ]);

        $order->update($validated);

        return response()->json([
            'data' => $order->refresh()->load(['user:id,name,email,phone', 'assignedEmployee:id,name', 'items']),
        ]);
    }

    public function updateStatus(Request $request, Order $order, OrderStatusService $statusService): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(['confirmed', 'processing', 'shipped', 'delivered', 'completed', 'cancelled'])],
        ]);

        return response()->json([
            'data' => $statusService->update($order, $validated['status'])
                ->load(['user:id,name,email,phone', 'assignedEmployee:id,name', 'items']),
        ]);
    }
}
