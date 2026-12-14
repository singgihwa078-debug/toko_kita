<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Http\Resources\PurchaseResource;
use App\Models\Order;
use App\Models\OrderDetail;
use App\Models\Product;
use App\Models\ProductReturn;
use App\Models\Purchase;
use App\Models\Sale;
use App\Models\SaleDetail;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Pagination\Paginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function sales(Request $request): JsonResponse
    {
        [$from, $to] = $this->dateRange($request);
        $channel = $request->input('channel', 'all');
        $paymentMethod = $request->input('payment_method');

        $sales = collect();
        $orders = collect();

        if (in_array($channel, ['all', 'pos'], true)) {
            $salesQuery = Sale::query()
                ->with(['customer', 'user'])
                ->where('status', Sale::STATUS_COMPLETED)
                ->whereBetween(DB::raw('DATE(sale_date)'), [$from, $to]);

            if ($paymentMethod) {
                $salesQuery->where('payment_method', $paymentMethod);
            }

            $sales = $salesQuery->get()->map(fn (Sale $sale): array => [
                'id' => $sale->id,
                'number' => $sale->invoice_number,
                'channel' => 'pos',
                'date' => $sale->sale_date?->toIso8601String(),
                'customer' => $sale->customer?->name ?? 'Pelanggan Umum',
                'cashier' => $sale->user?->name,
                'total' => (float) $sale->total,
                'subtotal' => (float) $sale->subtotal,
                'discount' => (float) $sale->discount,
                'tax' => (float) $sale->tax,
                'status' => $sale->status,
                'payment_method' => $sale->payment_method,
                'payment_status' => 'paid',
            ]);
        }

        if (in_array($channel, ['all', 'online'], true)) {
            $ordersQuery = Order::query()
                ->with(['customer', 'user'])
                ->whereBetween(DB::raw('DATE(placed_at)'), [$from, $to]);

            if ($paymentMethod) {
                $ordersQuery->where('payment_method', $paymentMethod);
            }

            $orders = $ordersQuery->get()->map(fn (Order $order): array => [
                'id' => $order->id,
                'number' => $order->order_number,
                'channel' => 'online',
                'date' => $order->placed_at?->toIso8601String(),
                'customer' => $order->customer?->name ?? $order->user?->name ?? 'Pelanggan',
                'cashier' => null,
                'total' => (float) $order->total,
                'subtotal' => (float) $order->subtotal,
                'discount' => (float) $order->discount,
                'tax' => 0.0,
                'status' => $order->status,
                'payment_method' => $order->payment_method,
                'payment_status' => $order->payment_status,
            ]);
        }

        $rows = $sales->concat($orders)->sortByDesc('date')->values();

        $posRevenue = $sales->sum('total');
        $onlineRevenue = $orders->where('payment_status', Order::PAYMENT_PAID)->sum('total');
        $totalRevenue = $posRevenue + $onlineRevenue;
        $transactionCount = $sales->count() + $orders->where('payment_status', Order::PAYMENT_PAID)->count();

        $chart = $this->salesChart($from, $to, $channel, $paymentMethod);

        $paginated = $this->paginateCollection($request, $rows);

        return response()->json([
            'data' => $paginated->items(),
            'meta' => $this->paginationMeta($paginated),
            'summary' => [
                'total_revenue' => round($totalRevenue, 2),
                'pos_revenue' => round($posRevenue, 2),
                'online_revenue' => round($onlineRevenue, 2),
                'total_transactions' => $transactionCount,
                'pos_transactions' => $sales->count(),
                'online_transactions' => $orders->where('payment_status', Order::PAYMENT_PAID)->count(),
                'total_discount' => round($sales->sum('discount') + $orders->sum('discount'), 2),
                'average_transaction' => $transactionCount > 0 ? round($totalRevenue / $transactionCount, 2) : 0,
            ],
            'chart' => $chart,
            'range' => ['from' => $from, 'to' => $to],
        ]);
    }

    public function purchases(Request $request): JsonResponse
    {
        [$from, $to] = $this->dateRange($request);

        $query = Purchase::query()
            ->with(['supplier', 'user'])
            ->whereBetween(DB::raw('DATE(purchase_date)'), [$from, $to]);

        if ($request->filled('supplier_id')) {
            $query->where('supplier_id', $request->integer('supplier_id'));
        }

        if ($search = trim((string) $request->input('search'))) {
            $query->where('invoice_number', 'like', "%{$search}%");
        }

        $purchases = $query->orderByDesc('purchase_date')->orderByDesc('id')->get();

        $chart = $purchases
            ->groupBy(fn (Purchase $purchase): string => $purchase->purchase_date?->toDateString() ?? '')
            ->map(fn (Collection $group, string $date): array => [
                'date' => $date,
                'label' => $date ? now()->parse($date)->translatedFormat('d M') : '-',
                'total' => (float) $group->sum('total'),
                'transactions' => $group->count(),
            ])
            ->sortBy('date')
            ->values();

        $paginated = $this->paginateCollection($request, $purchases);

        return response()->json([
            'data' => PurchaseResource::collection($paginated->items())->resolve($request),
            'meta' => $this->paginationMeta($paginated),
            'summary' => [
                'total_purchases' => $purchases->count(),
                'total_spend' => (float) $purchases->sum('total'),
                'total_discount' => (float) $purchases->sum('discount'),
                'average_purchase' => $purchases->count() > 0
                    ? round((float) $purchases->avg('total'), 2)
                    : 0,
            ],
            'chart' => $chart,
            'range' => ['from' => $from, 'to' => $to],
        ]);
    }

    public function stock(Request $request): JsonResponse
    {
        $query = Product::query()->with('category');

        if ($search = trim((string) $request->input('search'))) {
            $query->where(function ($builder) use ($search): void {
                $builder->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%");
            });
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->integer('category_id'));
        }

        if ($request->boolean('low_stock')) {
            $query->lowStock();
        }

        $products = $query->orderBy('stock')->orderBy('name')->get();

        $aggregate = Product::query()
            ->selectRaw('COALESCE(SUM(stock), 0) as units, COALESCE(SUM(stock * purchase_price), 0) as cost_value, COALESCE(SUM(stock * selling_price), 0) as sale_value')
            ->first();

        $paginated = $this->paginateCollection($request, $products);

        return response()->json([
            'data' => ProductResource::collection($paginated->items())->resolve($request),
            'meta' => $this->paginationMeta($paginated),
            'summary' => [
                'total_products' => $products->count(),
                'total_units' => (int) $aggregate->units,
                'inventory_cost_value' => (float) $aggregate->cost_value,
                'inventory_sale_value' => (float) $aggregate->sale_value,
                'low_stock_count' => $products->filter(fn (Product $product): bool => $product->isLowStock())->count(),
                'out_of_stock_count' => $products->where('stock', '<=', 0)->count(),
            ],
        ]);
    }

    public function profit(Request $request): JsonResponse
    {
        [$from, $to] = $this->dateRange($request);

        $posSales = Sale::query()
            ->where('status', Sale::STATUS_COMPLETED)
            ->whereBetween(DB::raw('DATE(sale_date)'), [$from, $to])
            ->get();

        $paidOrders = Order::query()
            ->where('payment_status', Order::PAYMENT_PAID)
            ->whereBetween(DB::raw('DATE(placed_at)'), [$from, $to])
            ->get();

        $posRevenue = (float) $posSales->sum(fn (Sale $sale): float => (float) $sale->subtotal - (float) $sale->discount);
        $onlineRevenue = (float) $paidOrders->sum(fn (Order $order): float => (float) $order->subtotal - (float) $order->discount);

        $posCost = (float) SaleDetail::query()
            ->whereHas('sale', fn ($query) => $query->where('status', Sale::STATUS_COMPLETED)
                ->whereBetween(DB::raw('DATE(sale_date)'), [$from, $to]))
            ->sum(DB::raw('cost_price * quantity'));

        $onlineCost = (float) OrderDetail::query()
            ->whereHas('order', fn ($query) => $query->where('payment_status', Order::PAYMENT_PAID)
                ->whereBetween(DB::raw('DATE(placed_at)'), [$from, $to]))
            ->sum(DB::raw('cost_price * quantity'));

        $returnsTotal = (float) ProductReturn::query()
            ->where('status', ProductReturn::STATUS_COMPLETED)
            ->whereBetween(DB::raw('DATE(return_date)'), [$from, $to])
            ->sum('total');

        $revenue = $posRevenue + $onlineRevenue;
        $cost = $posCost + $onlineCost;
        $grossProfit = $revenue - $cost - $returnsTotal;
        $margin = $revenue > 0 ? round(($grossProfit / $revenue) * 100, 2) : 0;

        $saleDetails = SaleDetail::query()
            ->with('product')
            ->whereHas('sale', fn ($query) => $query->where('status', Sale::STATUS_COMPLETED)
                ->whereBetween(DB::raw('DATE(sale_date)'), [$from, $to]))
            ->get();

        $orderDetails = OrderDetail::query()
            ->with('product')
            ->whereHas('order', fn ($query) => $query->where('payment_status', Order::PAYMENT_PAID)
                ->whereBetween(DB::raw('DATE(placed_at)'), [$from, $to]))
            ->get();

        $topProducts = $saleDetails->concat($orderDetails)
            ->groupBy('product_id')
            ->map(function (Collection $rows, int $productId): ?array {
                $product = $rows->first()->product;

                if (! $product) {
                    return null;
                }

                $productRevenue = (float) $rows->sum('subtotal');
                $productCost = (float) $rows->sum(fn ($row): float => (float) $row->cost_price * (int) $row->quantity);

                return [
                    'id' => $productId,
                    'name' => $product->name,
                    'sku' => $product->sku,
                    'quantity' => (int) $rows->sum('quantity'),
                    'revenue' => $productRevenue,
                    'cost' => $productCost,
                    'profit' => $productRevenue - $productCost,
                ];
            })
            ->filter()
            ->sortByDesc('profit')
            ->take(5)
            ->values();

        $chart = $this->profitChart($from, $to);

        return response()->json([
            'summary' => [
                'revenue' => round($revenue, 2),
                'pos_revenue' => round($posRevenue, 2),
                'online_revenue' => round($onlineRevenue, 2),
                'cost_of_goods' => round($cost, 2),
                'returns_total' => round($returnsTotal, 2),
                'gross_profit' => round($grossProfit, 2),
                'margin_percent' => $margin,
                'total_transactions' => $posSales->count() + $paidOrders->count(),
            ],
            'chart' => $chart,
            'top_products' => $topProducts,
            'recent_returns' => ProductReturn::query()
                ->with('customer')
                ->latest('return_date')
                ->limit(5)
                ->get()
                ->map(fn (ProductReturn $return): array => [
                    'id' => $return->id,
                    'return_number' => $return->return_number,
                    'customer' => $return->customer?->name ?? 'Pelanggan Umum',
                    'total' => (float) $return->total,
                    'return_date' => $return->return_date?->toIso8601String(),
                ]),
            'range' => ['from' => $from, 'to' => $to],
        ]);
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function dateRange(Request $request): array
    {
        $from = $request->filled('from')
            ? $request->date('from')->toDateString()
            : now()->subDays(29)->toDateString();

        $to = $request->filled('to')
            ? $request->date('to')->toDateString()
            : now()->toDateString();

        return [$from, $to];
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    private function salesChart(string $from, string $to, string $channel, ?string $paymentMethod): Collection
    {
        $posDaily = collect();
        $onlineDaily = collect();

        if (in_array($channel, ['all', 'pos'], true)) {
            $query = Sale::query()
                ->where('status', Sale::STATUS_COMPLETED)
                ->whereBetween(DB::raw('DATE(sale_date)'), [$from, $to]);

            if ($paymentMethod) {
                $query->where('payment_method', $paymentMethod);
            }

            $posDaily = $query
                ->selectRaw('DATE(sale_date) as day, SUM(total) as total, COUNT(*) as transactions')
                ->groupBy('day')
                ->get()
                ->keyBy('day');
        }

        if (in_array($channel, ['all', 'online'], true)) {
            $query = Order::query()
                ->where('payment_status', Order::PAYMENT_PAID)
                ->whereBetween(DB::raw('DATE(placed_at)'), [$from, $to]);

            if ($paymentMethod) {
                $query->where('payment_method', $paymentMethod);
            }

            $onlineDaily = $query
                ->selectRaw('DATE(placed_at) as day, SUM(total) as total, COUNT(*) as transactions')
                ->groupBy('day')
                ->get()
                ->keyBy('day');
        }

        $period = now()->parse($from)->daysUntil(now()->parse($to));

        return collect($period)
            ->map(function ($date) use ($posDaily, $onlineDaily): array {
                $key = $date->toDateString();
                $pos = (float) ($posDaily[$key]->total ?? 0);
                $online = (float) ($onlineDaily[$key]->total ?? 0);

                return [
                    'date' => $key,
                    'label' => $date->translatedFormat('d M'),
                    'pos' => $pos,
                    'online' => $online,
                    'total' => $pos + $online,
                    'transactions' => (int) ($posDaily[$key]->transactions ?? 0) + (int) ($onlineDaily[$key]->transactions ?? 0),
                ];
            })
            ->values();
    }

    /**
     * @return Collection<int, array<string, mixed>>
     */
    private function profitChart(string $from, string $to): Collection
    {
        $posDaily = DB::table('sales')
            ->join('sale_details', 'sale_details.sale_id', '=', 'sales.id')
            ->where('sales.status', Sale::STATUS_COMPLETED)
            ->whereBetween(DB::raw('DATE(sales.sale_date)'), [$from, $to])
            ->selectRaw('DATE(sales.sale_date) as day, SUM(sale_details.subtotal - sale_details.discount) as revenue, SUM(sale_details.cost_price * sale_details.quantity) as cost')
            ->groupBy('day')
            ->get()
            ->keyBy('day');

        $onlineDaily = DB::table('orders')
            ->join('order_details', 'order_details.order_id', '=', 'orders.id')
            ->where('orders.payment_status', Order::PAYMENT_PAID)
            ->whereBetween(DB::raw('DATE(orders.placed_at)'), [$from, $to])
            ->selectRaw('DATE(orders.placed_at) as day, SUM(order_details.subtotal) as revenue, SUM(order_details.cost_price * order_details.quantity) as cost')
            ->groupBy('day')
            ->get()
            ->keyBy('day');

        $returnDaily = DB::table('returns')
            ->where('status', ProductReturn::STATUS_COMPLETED)
            ->whereBetween(DB::raw('DATE(return_date)'), [$from, $to])
            ->selectRaw('DATE(return_date) as day, SUM(total) as total')
            ->groupBy('day')
            ->get()
            ->keyBy('day');

        $period = now()->parse($from)->daysUntil(now()->parse($to));

        return collect($period)->map(function ($date) use ($posDaily, $onlineDaily, $returnDaily): array {
            $key = $date->toDateString();
            $revenue = (float) ($posDaily[$key]->revenue ?? 0) + (float) ($onlineDaily[$key]->revenue ?? 0);
            $cost = (float) ($posDaily[$key]->cost ?? 0) + (float) ($onlineDaily[$key]->cost ?? 0);
            $returns = (float) ($returnDaily[$key]->total ?? 0);

            return [
                'date' => $key,
                'label' => $date->translatedFormat('d M'),
                'revenue' => $revenue,
                'cost' => $cost,
                'returns' => $returns,
                'profit' => $revenue - $cost - $returns,
            ];
        })->values();
    }

    /**
     * @param  Collection<int, mixed>  $rows
     */
    private function paginateCollection(Request $request, Collection $rows): LengthAwarePaginator
    {
        $perPage = min(max($request->integer('per_page', 15), 1), 100);
        $page = Paginator::resolveCurrentPage();
        $items = $rows->forPage($page, $perPage)->values();

        return new LengthAwarePaginator($items, $rows->count(), $perPage, $page, [
            'path' => Paginator::resolveCurrentPath(),
        ]);
    }

    /**
     * @return array<string, int>
     */
    private function paginationMeta(LengthAwarePaginator $paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'from' => $paginator->firstItem() ?? 0,
            'to' => $paginator->lastItem() ?? 0,
        ];
    }
}
