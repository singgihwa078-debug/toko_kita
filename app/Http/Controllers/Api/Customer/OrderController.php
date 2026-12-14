<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class OrderController extends Controller
{
    public function __construct(private readonly OrderService $orders) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Order::query()
            ->where('user_id', $request->user()->id)
            ->with(['details', 'payments']);

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('payment_status')) {
            $query->where('payment_status', $request->input('payment_status'));
        }

        if ($search = trim((string) $request->input('search'))) {
            $query->where('order_number', 'like', "%{$search}%");
        }

        $orders = $query
            ->latest('placed_at')
            ->latest('id')
            ->paginate(min(max($request->integer('per_page', 10), 1), 50));

        return OrderResource::collection($orders);
    }

    public function show(Order $order): JsonResponse
    {
        Gate::authorize('view', $order);

        return response()->json([
            'data' => new OrderResource($order->load(['details.product', 'payments', 'customer'])),
        ]);
    }

    public function pay(Order $order): JsonResponse
    {
        Gate::authorize('pay', $order);

        return response()->json([
            'message' => 'Pembayaran manual tidak tersedia. Silakan gunakan halaman pembayaran Duitku.',
        ], 422);
    }

    public function cancel(Order $order): JsonResponse
    {
        Gate::authorize('cancel', $order);

        $order = $this->orders->cancel($order);

        return response()->json([
            'message' => 'Pesanan berhasil dibatalkan.',
            'data' => new OrderResource($order),
        ]);
    }
}
