<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\CheckoutRequest;
use App\Http\Resources\CartResource;
use App\Http\Resources\OrderResource;
use App\Http\Resources\StoreSettingResource;
use App\Models\StoreSetting;
use App\Services\CartService;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CheckoutController extends Controller
{
    public function __construct(
        private readonly CartService $carts,
        private readonly OrderService $orders,
    ) {}

    public function summary(Request $request): JsonResponse
    {
        $user = $request->user();
        $cart = $this->carts->forUser($user)->load('items.product.category');

        return response()->json([
            'cart' => new CartResource($cart),
            'summary' => $this->carts->summary($cart),
            'customer' => [
                'name' => $user->name,
                'phone' => $user->phone,
                'address' => $user->address ?? $user->customer?->address,
            ],
            'store' => new StoreSettingResource(StoreSetting::current()),
            'payment_methods' => ['transfer', 'qris', 'card'],
            'shipping_note' => 'Gratis ongkir untuk pembelian minimal Rp500.000.',
        ]);
    }

    public function store(CheckoutRequest $request): JsonResponse
    {
        $order = $this->orders->createFromCart($request->user(), $request->validated());

        return response()->json([
            'message' => 'Pesanan berhasil dibuat. Silakan selesaikan pembayaran.',
            'data' => new OrderResource($order),
        ], 201);
    }
}
