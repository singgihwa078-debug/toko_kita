<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\OrderResource;
use App\Http\Resources\ProductResource;
use App\Http\Resources\StoreSettingResource;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HomeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $ordersQuery = Order::query()->where('user_id', $user->id);

        $recentOrders = (clone $ordersQuery)
            ->with(['details', 'payments'])
            ->latest('placed_at')
            ->limit(5)
            ->get();

        $featuredProducts = Product::query()
            ->active()
            ->where('stock', '>', 0)
            ->with('category')
            ->orderByDesc('created_at')
            ->limit(8)
            ->get();

        $categories = Category::query()
            ->where('is_active', true)
            ->withCount(['products' => fn ($query) => $query->where('is_active', true)])
            ->orderBy('name')
            ->get();

        $cartItems = CartItem::query()
            ->whereHas('cart', fn ($query) => $query->where('user_id', $user->id))
            ->sum('quantity');

        return response()->json([
            'stats' => [
                'total_orders' => (clone $ordersQuery)->count(),
                'active_orders' => (clone $ordersQuery)
                    ->whereIn('status', [Order::STATUS_PENDING, Order::STATUS_PROCESSING, Order::STATUS_SHIPPED])
                    ->count(),
                'total_spent' => (float) (clone $ordersQuery)
                    ->where('payment_status', Order::PAYMENT_PAID)
                    ->sum('total'),
                'cart_items' => (int) $cartItems,
            ],
            'recent_orders' => OrderResource::collection($recentOrders),
            'featured_products' => ProductResource::collection($featuredProducts),
            'categories' => CategoryResource::collection($categories),
            'store' => new StoreSettingResource(StoreSetting::current()),
        ]);
    }
}
