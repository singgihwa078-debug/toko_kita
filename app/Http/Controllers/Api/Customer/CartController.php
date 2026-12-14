<?php

namespace App\Http\Controllers\Api\Customer;

use App\Http\Controllers\Controller;
use App\Http\Resources\CartResource;
use App\Models\CartItem;
use App\Services\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function __construct(private readonly CartService $carts) {}

    public function show(Request $request): JsonResponse
    {
        $cart = $this->carts->forUser($request->user())->load('items.product.category');

        return $this->cartResponse($cart);
    }

    public function add(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity' => ['nullable', 'integer', 'min:1'],
        ]);

        $cart = $this->carts->add(
            $request->user(),
            $validated['product_id'],
            (int) ($validated['quantity'] ?? 1),
        );

        return $this->cartResponse($cart);
    }

    public function update(Request $request, CartItem $cartItem): JsonResponse
    {
        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1'],
        ]);

        $cart = $this->carts->update($request->user(), $cartItem, (int) $validated['quantity']);

        return $this->cartResponse($cart);
    }

    public function remove(Request $request, CartItem $cartItem): JsonResponse
    {
        $cart = $this->carts->remove($request->user(), $cartItem);

        return $this->cartResponse($cart);
    }

    public function clear(Request $request): JsonResponse
    {
        $this->carts->clear($request->user());

        return $this->cartResponse($this->carts->forUser($request->user())->load('items.product.category'));
    }

    private function cartResponse($cart): JsonResponse
    {
        return response()->json([
            'data' => new CartResource($cart),
            'summary' => $this->carts->summary($cart),
        ]);
    }
}
