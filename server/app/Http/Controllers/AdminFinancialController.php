<?php

namespace App\Http\Controllers;

use App\Models\BusinessExpense;
use App\Models\FinancialTaxRule;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentGatewaySetting;
use App\Models\PayoutRecord;
use App\Models\Product;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminFinancialController extends Controller
{
    public function taxRules(): JsonResponse { return response()->json(['data' => FinancialTaxRule::query()->latest()->get()]); }
    public function storeTaxRule(Request $request): JsonResponse { $rule = FinancialTaxRule::query()->create($this->taxRuleData($request)); return response()->json(['data' => $rule], 201); }
    public function updateTaxRule(Request $request, FinancialTaxRule $rule): JsonResponse { $rule->update($this->taxRuleData($request)); return response()->json(['data' => $rule->refresh()]); }
    public function deleteTaxRule(FinancialTaxRule $rule): JsonResponse { $rule->delete(); return response()->json(['message' => 'Tax rule deleted.']); }

    public function gateways(): JsonResponse
    {
        $gateways = PaymentGatewaySetting::query()->orderBy('provider')->get()->map(fn (PaymentGatewaySetting $gateway) => $this->presentGateway($gateway));
        return response()->json(['data' => $gateways]);
    }
    public function storeGateway(Request $request): JsonResponse { $gateway = PaymentGatewaySetting::query()->create($this->gatewayData($request)); return response()->json(['data' => $this->presentGateway($gateway)], 201); }
    public function updateGateway(Request $request, PaymentGatewaySetting $gateway): JsonResponse
    {
        $data = $this->gatewayData($request, $gateway);
        if (blank($data['secret_key'] ?? null)) unset($data['secret_key']);
        $gateway->update($data);
        return response()->json(['data' => $this->presentGateway($gateway->refresh())]);
    }
    public function deleteGateway(PaymentGatewaySetting $gateway): JsonResponse { $gateway->delete(); return response()->json(['message' => 'Payment gateway removed.']); }

    public function payouts(): JsonResponse { return response()->json(['data' => PayoutRecord::query()->latest('payout_date')->latest()->get()]); }
    public function storePayout(Request $request): JsonResponse { $payout = PayoutRecord::query()->create($this->payoutData($request)); return response()->json(['data' => $payout], 201); }
    public function updatePayout(Request $request, PayoutRecord $payout): JsonResponse { $payout->update($this->payoutData($request)); return response()->json(['data' => $payout->refresh()]); }
    public function deletePayout(PayoutRecord $payout): JsonResponse { $payout->delete(); return response()->json(['message' => 'Payout record deleted.']); }

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'from' => ['sometimes', 'date_format:Y-m-d'],
            'to' => ['sometimes', 'date_format:Y-m-d', 'after_or_equal:from'],
            'summary_only' => ['sometimes', 'boolean'],
            'expenses_only' => ['sometimes', 'boolean'],
        ]);
        $from = CarbonImmutable::parse($validated['from'] ?? now()->startOfMonth()->toDateString())->startOfDay();
        $to = CarbonImmutable::parse($validated['to'] ?? now()->toDateString())->endOfDay();

        $orders = $this->completedOrdersForPeriod($from, $to);
        $expensesQuery = BusinessExpense::query()->whereBetween('expense_date', [
            $from->toDateString(),
            $to->toDateString(),
        ]);

        // The finance landing page needs headline totals only. Avoid loading every
        // order item and looking up legacy product costs just to render its cards.
        if ($request->boolean('summary_only')) {
            $sales = (float) (clone $orders)->sum('total');
            $orderCount = (clone $orders)->count();
            $expenses = (float) (clone $expensesQuery)->sum('amount');
            $costSummary = $this->orderCostSummary($orders);
            $costOfGoods = $costSummary['cost_of_goods'];
            $unknownCostItems = $costSummary['unknown_cost_items'];
            $profitIsComplete = $unknownCostItems === 0;

            return response()->json(['data' => [
                'period' => ['from' => $from->toDateString(), 'to' => $to->toDateString()],
                'summary' => [
                    'sales' => $sales,
                    'cost_of_goods' => $costOfGoods,
                    'expenses' => $expenses,
                    'gross_profit' => $profitIsComplete ? $sales - $costOfGoods : null,
                    'net_profit' => $profitIsComplete ? $sales - $costOfGoods - $expenses : null,
                    'order_count' => $orderCount,
                    'unknown_cost_items' => $unknownCostItems,
                    'estimated_cost_items' => $costSummary['estimated_cost_items'],
                ],
                'transactions' => [],
            ]])->header('Cache-Control', 'no-store, private');
        }

        if ($request->boolean('expenses_only')) {
            $expenses = (float) (clone $expensesQuery)->sum('amount');
            $expenseTransactions = (clone $expensesQuery)->latest('expense_date')->latest('id')->limit(100)->get()
                ->map(fn (BusinessExpense $expense) => [
                    'id' => 'expense-'.$expense->id,
                    'expense_id' => $expense->id,
                    'type' => 'expense',
                    'title' => $expense->title,
                    'category' => $expense->category,
                    'date' => $expense->expense_date->toDateString(),
                    'amount' => (float) $expense->amount,
                ]);

            return response()->json(['data' => [
                'period' => ['from' => $from->toDateString(), 'to' => $to->toDateString()],
                'summary' => ['expenses' => $expenses],
                'transactions' => $expenseTransactions->values(),
            ]])->header('Cache-Control', 'no-store, private');
        }

        $sales = (float) (clone $orders)->sum('total');
        $orderCount = (clone $orders)->count();
        $costSummary = $this->orderCostSummary($orders);
        $costOfGoods = $costSummary['cost_of_goods'];
        $unknownCostItems = $costSummary['unknown_cost_items'];
        $estimatedCostItems = $costSummary['estimated_cost_items'];

        $expenses = (float) (clone $expensesQuery)->sum('amount');
        $profitIsComplete = $unknownCostItems === 0;

        $saleTransactions = $this->completedOrdersForPeriod($from, $to)
            ->orderByRaw('COALESCE(completed_at, created_at) DESC')
            ->limit(100)
            ->get(['id', 'order_number', 'status', 'total', 'created_at', 'completed_at'])
            ->map(fn (Order $order) => [
                'id' => 'order-'.$order->id,
                'type' => 'sale',
                'title' => 'অর্ডার '.$order->order_number,
                'category' => 'বিক্রয়',
                'date' => ($order->completed_at ?? $order->created_at)->toDateString(),
                'status' => $order->status,
                'amount' => (float) $order->total,
            ]);
        $expenseTransactions = (clone $expensesQuery)
            ->latest('expense_date')
            ->latest('id')
            ->limit(100)
            ->get()
            ->map(fn (BusinessExpense $expense) => [
                'id' => 'expense-'.$expense->id,
                'expense_id' => $expense->id,
                'type' => 'expense',
                'title' => $expense->title,
                'category' => $expense->category,
                'date' => $expense->expense_date->toDateString(),
                'amount' => (float) $expense->amount,
            ]);

        return response()->json([
            'data' => [
                'period' => ['from' => $from->toDateString(), 'to' => $to->toDateString()],
                'summary' => [
                    'sales' => $sales,
                    'cost_of_goods' => $costOfGoods,
                    'expenses' => $expenses,
                    'gross_profit' => $profitIsComplete ? $sales - $costOfGoods : null,
                    'net_profit' => $profitIsComplete ? $sales - $costOfGoods - $expenses : null,
                    'order_count' => $orderCount,
                    'unknown_cost_items' => $unknownCostItems,
                    'estimated_cost_items' => $estimatedCostItems,
                ],
                'transactions' => $saleTransactions
                    ->concat($expenseTransactions)
                    ->sortByDesc('date')
                    ->take(100)
                    ->values(),
            ],
        ])->header('Cache-Control', 'no-store, private');
    }

    public function storeExpense(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'category' => ['required', 'string', 'max:60'],
            'amount' => ['required', 'numeric', 'gt:0', 'max:9999999999.99'],
            'expense_date' => ['required', 'date_format:Y-m-d'],
        ]);

        $expense = BusinessExpense::query()->create($validated);

        return response()->json(['data' => $expense], 201);
    }

    public function destroyExpense(BusinessExpense $expense): JsonResponse
    {
        $expense->delete();

        return response()->json(['message' => 'খরচের তথ্য মুছে ফেলা হয়েছে।']);
    }

    private function completedOrdersForPeriod(CarbonImmutable $from, CarbonImmutable $to): Builder
    {
        return Order::query()
            ->whereIn('status', ['delivered', 'completed'])
            ->where(function (Builder $query) use ($from, $to): void {
                $query->whereBetween('completed_at', [$from, $to])
                    ->orWhere(function (Builder $legacyQuery) use ($from, $to): void {
                        $legacyQuery->whereNull('completed_at')
                            ->whereBetween('created_at', [$from, $to]);
                    });
            });
    }

    /** Aggregate historical order-item costs in SQL and resolve only legacy products. */
    private function orderCostSummary(Builder $orders): array
    {
        $itemCosts = OrderItem::query()
            ->whereIn('order_id', (clone $orders)->select('id'))
            ->selectRaw('COALESCE(SUM(cost_price * quantity), 0) as snapshot_cost, SUM(CASE WHEN cost_price IS NULL THEN 1 ELSE 0 END) as missing_lines')
            ->first();
        $costOfGoods = (float) ($itemCosts->snapshot_cost ?? 0);
        $missingLines = (int) ($itemCosts->missing_lines ?? 0);
        $estimatedCostItems = 0;

        $legacyCosts = OrderItem::query()
            ->whereIn('order_id', (clone $orders)->select('id'))
            ->whereNull('cost_price')
            ->whereNotNull('product_id')
            ->selectRaw('product_id, SUM(quantity) as quantity, COUNT(*) as line_count')
            ->groupBy('product_id')
            ->get();
        $legacyProductIds = $legacyCosts->pluck('product_id')->unique()->values();
        $products = $legacyProductIds->isEmpty()
            ? collect()
            : Product::query()->whereIn('_id', $legacyProductIds->all())->get(['_id', 'cost_price'])->keyBy(
                fn (Product $product) => (string) $product->getKey()
            );

        foreach ($legacyCosts as $legacyCost) {
            $productCost = $products->get((string) $legacyCost->product_id)?->cost_price;
            if ($productCost === null) continue;
            $costOfGoods += (float) $productCost * (int) $legacyCost->quantity;
            $estimatedCostItems += (int) $legacyCost->line_count;
        }

        return [
            'cost_of_goods' => $costOfGoods,
            'estimated_cost_items' => $estimatedCostItems,
            'unknown_cost_items' => max(0, $missingLines - $estimatedCostItems),
        ];
    }

    private function taxRuleData(Request $request): array
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'jurisdiction' => ['nullable', 'string', 'max:160'],
            'tax_type' => ['required', Rule::in(['percentage', 'fixed'])],
            'rate' => ['required', 'numeric', 'min:0', 'max:1000000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        if ($validated['tax_type'] === 'percentage' && (float) $validated['rate'] > 100) {
            throw \Illuminate\Validation\ValidationException::withMessages(['rate' => ['Percentage tax cannot be greater than 100%.']]);
        }
        return $validated;
    }

    private function gatewayData(Request $request, ?PaymentGatewaySetting $gateway = null): array
    {
        return $request->validate([
            'provider' => ['required', 'string', 'max:100', Rule::unique('payment_gateway_settings', 'provider')->ignore($gateway?->id)],
            'merchant_id' => ['nullable', 'string', 'max:160'],
            'environment' => ['required', Rule::in(['sandbox', 'production'])],
            'public_key' => ['nullable', 'string', 'max:1000'],
            'secret_key' => ['nullable', 'string', 'max:4000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }

    private function presentGateway(PaymentGatewaySetting $gateway): array
    {
        return [
            'id' => $gateway->id,
            'provider' => $gateway->provider,
            'merchant_id' => $gateway->merchant_id,
            'environment' => $gateway->environment,
            'public_key' => $gateway->public_key,
            'is_active' => $gateway->is_active,
            'has_secret' => filled($gateway->secret_key),
        ];
    }

    private function payoutData(Request $request): array
    {
        return $request->validate([
            'payee_name' => ['required', 'string', 'max:160'],
            'payee_type' => ['required', Rule::in(['staff', 'vendor'])],
            'reference' => ['nullable', 'string', 'max:120'],
            'amount' => ['required', 'numeric', 'gt:0', 'max:9999999999.99'],
            'payout_date' => ['required', 'date_format:Y-m-d'],
            'status' => ['required', Rule::in(['pending', 'paid', 'cancelled'])],
            'note' => ['nullable', 'string', 'max:2000'],
        ]);
    }
}
