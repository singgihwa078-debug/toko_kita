<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateOrderStatusRequest;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class OrderController extends Controller
{
    public function __construct(private readonly OrderService $orders) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Order::query()->with(['customer', 'user'])->withCount('details');

        if ($search = trim((string) $request->input('search'))) {
            $query->where(function ($builder) use ($search): void {
                $builder->where('order_number', 'like', "%{$search}%")
                    ->orWhereHas('customer', fn ($customerQuery) => $customerQuery->where('name', 'like', "%{$search}%"));
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('payment_status')) {
            $query->where('payment_status', $request->input('payment_status'));
        }

        if ($request->filled('from')) {
            $query->whereDate('placed_at', '>=', $request->date('from'));
        }

        if ($request->filled('to')) {
            $query->whereDate('placed_at', '<=', $request->date('to'));
        }

        $orders = $query
            ->latest('placed_at')
            ->latest('id')
            ->paginate(min(max($request->integer('per_page', 15), 1), 100));

        return OrderResource::collection($orders);
    }

    public function show(Order $order): JsonResponse
    {
        return response()->json([
            'data' => new OrderResource($order->load(['details.product', 'customer', 'user', 'payments'])),
        ]);
    }

    public function updateStatus(UpdateOrderStatusRequest $request, Order $order): JsonResponse
    {
        $order = $this->orders->updateStatus($order, $request->validated('status'));

        return response()->json([
            'message' => 'Status pesanan berhasil diperbarui.',
            'data' => new OrderResource($order),
        ]);
    }

    public function cancel(Order $order): JsonResponse
    {
        $order = $this->orders->cancel($order);

        return response()->json([
            'message' => 'Pesanan berhasil dibatalkan dan stok dikembalikan.',
            'data' => new OrderResource($order),
        ]);
    }
}
