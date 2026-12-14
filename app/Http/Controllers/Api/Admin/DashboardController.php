<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Http\Resources\StoreSettingResource;
use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderDetail;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleDetail;
use App\Models\StockMovement;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $chartStart = now()->subDays(6)->startOfDay();

        $totalRevenue = (float) Sale::query()->where('status', Sale::STATUS_COMPLETED)->sum('total')
            + (float) Order::query()->where('payment_status', Order::PAYMENT_PAID)->sum('total');

        $totalTransactions = Sale::query()->where('status', Sale::STATUS_COMPLETED)->count()
            + Order::query()->where('payment_status', Order::PAYMENT_PAID)->count();

        $todayRevenue = (float) Sale::query()
            ->where('status', Sale::STATUS_COMPLETED)
            ->whereDate('sale_date', today())
            ->sum('total')
            + (float) Order::query()
                ->where('payment_status', Order::PAYMENT_PAID)
                ->whereDate('placed_at', today())
                ->sum('total');

        $monthRevenue = (float) Sale::query()
            ->where('status', Sale::STATUS_COMPLETED)
            ->whereBetween('sale_date', [now()->startOfMonth(), now()->endOfMonth()])
            ->sum('total')
            + (float) Order::query()
                ->where('payment_status', Order::PAYMENT_PAID)
                ->whereBetween('placed_at', [now()->startOfMonth(), now()->endOfMonth()])
                ->sum('total');

        $posDaily = Sale::query()
            ->where('status', Sale::STATUS_COMPLETED)
            ->where('sale_date', '>=', $chartStart)
            ->selectRaw('DATE(sale_date) as day, SUM(total) as total, COUNT(*) as transactions')
            ->groupBy('day')
            ->get()
            ->keyBy('day');

        $onlineDaily = Order::query()
            ->where('payment_status', Order::PAYMENT_PAID)
            ->where('placed_at', '>=', $chartStart)
            ->selectRaw('DATE(placed_at) as day, SUM(total) as total, COUNT(*) as transactions')
            ->groupBy('day')
            ->get()
            ->keyBy('day');

        $salesChart = collect(range(6, 0))->map(function (int $daysAgo) use ($posDaily, $onlineDaily): array {
            $date = now()->subDays($daysAgo)->toDateString();
            $pos = (float) ($posDaily[$date]->total ?? 0);
            $online = (float) ($onlineDaily[$date]->total ?? 0);

            return [
                'date' => $date,
                'label' => now()->subDays($daysAgo)->translatedFormat('D, d M'),
                'pos' => $pos,
                'online' => $online,
                'total' => $pos + $online,
                'transactions' => (int) ($posDaily[$date]->transactions ?? 0) + (int) ($onlineDaily[$date]->transactions ?? 0),
            ];
        })->values();

        $lowStockQuery = Product::query()->active()->lowStock();
        $lowStockProducts = (clone $lowStockQuery)
            ->with('category')
            ->orderBy('stock')
            ->limit(6)
            ->get();

        $topSaleDetails = SaleDetail::query()
            ->whereHas('sale', fn ($query) => $query->where('status', Sale::STATUS_COMPLETED))
            ->selectRaw('product_id, SUM(quantity) as quantity, SUM(subtotal) as revenue')
            ->groupBy('product_id')
            ->get();

        $topOrderDetails = OrderDetail::query()
            ->whereHas('order', fn ($query) => $query->where('payment_status', Order::PAYMENT_PAID))
            ->whereNotNull('product_id')
            ->selectRaw('product_id, SUM(quantity) as quantity, SUM(subtotal) as revenue')
            ->groupBy('product_id')
            ->get();

        $topProductIds = $topSaleDetails->pluck('product_id')
            ->merge($topOrderDetails->pluck('product_id'))
            ->unique()
            ->values();

        $topProductModels = Product::query()->whereIn('id', $topProductIds)->get()->keyBy('id');

        $topProducts = $topSaleDetails->concat($topOrderDetails)
            ->groupBy('product_id')
            ->map(function (Collection $rows, int $productId) use ($topProductModels): ?array {
                $product = $topProductModels->get($productId);

                if (! $product) {
                    return null;
                }

                return [
                    'id' => $product->id,
                    'name' => $product->name,
                    'sku' => $product->sku,
                    'image' => $product->image,
                    'quantity' => (int) $rows->sum('quantity'),
                    'revenue' => (float) $rows->sum('revenue'),
                ];
            })
            ->filter()
            ->sortByDesc('quantity')
            ->take(5)
            ->values();

        $recentSales = Sale::query()
            ->with(['customer', 'user'])
            ->latest('sale_date')
            ->limit(5)
            ->get()
            ->map(fn (Sale $sale): array => [
                'id' => $sale->id,
                'type' => 'sale',
                'number' => $sale->invoice_number,
                'customer' => $sale->customer?->name ?? 'Pelanggan Umum',
                'total' => (float) $sale->total,
                'status' => $sale->status,
                'payment_method' => $sale->payment_method,
                'date' => $sale->sale_date?->toIso8601String(),
            ]);

        $recentOrders = Order::query()
            ->with(['customer', 'user'])
            ->latest('placed_at')
            ->limit(5)
            ->get()
            ->map(fn (Order $order): array => [
                'id' => $order->id,
                'type' => 'order',
                'number' => $order->order_number,
                'customer' => $order->customer?->name ?? $order->user?->name ?? 'Pelanggan',
                'total' => (float) $order->total,
                'status' => $order->payment_status === Order::PAYMENT_PAID ? $order->status : 'unpaid',
                'payment_method' => $order->payment_method,
                'date' => $order->placed_at?->toIso8601String(),
            ]);

        $recentTransactions = $recentSales->concat($recentOrders)
            ->sortByDesc('date')
            ->take(6)
            ->values();

        $activities = StockMovement::query()
            ->with(['product', 'user'])
            ->latest()
            ->limit(6)
            ->get()
            ->map(fn (StockMovement $movement): array => [
                'id' => $movement->id,
                'type' => $movement->type,
                'product' => $movement->product?->name,
                'quantity' => (int) $movement->quantity,
                'stock_after' => (int) $movement->stock_after,
                'user' => $movement->user?->name ?? 'Sistem',
                'notes' => $movement->notes,
                'created_at' => $movement->created_at?->toIso8601String(),
            ]);

        return response()->json([
            'stats' => [
                'total_revenue' => $totalRevenue,
                'today_revenue' => $todayRevenue,
                'month_revenue' => $monthRevenue,
                'total_transactions' => $totalTransactions,
                'total_products' => Product::query()->active()->count(),
                'total_customers' => Customer::query()->count(),
                'low_stock_count' => (clone $lowStockQuery)->count(),
                'pending_orders' => Order::query()->where('status', Order::STATUS_PENDING)->count(),
            ],
            'sales_chart' => $salesChart,
            'top_products' => $topProducts,
            'recent_transactions' => $recentTransactions,
            'activities' => $activities,
            'low_stock_products' => ProductResource::collection($lowStockProducts),
            'store' => new StoreSettingResource(StoreSetting::current()),
        ]);
    }
}
