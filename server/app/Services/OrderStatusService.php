<?php

namespace App\Services;

use App\Models\Order;
use App\Models\ProductInventory;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderStatusService
{
    public function update(Order $order, string $nextStatus): Order
    {
        return DB::transaction(function () use ($order, $nextStatus) {
            $lockedOrder = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($lockedOrder->status === 'cancelled' && $nextStatus !== 'cancelled') {
                throw ValidationException::withMessages([
                    'status' => ['বাতিল করা order আবার চালু করা যাবে না।'],
                ]);
            }

            if (in_array($lockedOrder->status, ['shipped', 'delivered'], true) && $nextStatus === 'cancelled') {
                throw ValidationException::withMessages([
                    'status' => ['পাঠানো বা delivered order বাতিল করা যাবে না।'],
                ]);
            }

            if ($nextStatus === 'cancelled' && $lockedOrder->status !== 'cancelled') {
                $lockedOrder->load('items');

                foreach ($lockedOrder->items as $item) {
                    if ($item->product_id !== null) {
                        $inventory = ProductInventory::query()
                            ->where('product_id', (string) $item->product_id)
                            ->lockForUpdate()
                            ->first();

                        if ($inventory) {
                            $inventory->increment('stock', $item->quantity);
                        }
                    }
                }
            }

            $updates = ['status' => $nextStatus];
            if (in_array($nextStatus, ['delivered', 'completed'], true) && $lockedOrder->completed_at === null) {
                $updates['completed_at'] = now();
            }
            $lockedOrder->update($updates);

            return $lockedOrder->refresh();
        });
    }
}
