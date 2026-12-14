<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class CartService
{
    public function forUser(User $user): Cart
    {
        return Cart::query()->firstOrCreate(['user_id' => $user->id]);
    }

    public function add(User $user, int $productId, int $quantity = 1): Cart
    {
        $product = Product::query()->active()->findOrFail($productId);
        $cart = $this->forUser($user);

        $existing = $cart->items()->where('product_id', $product->id)->first();
        $newQuantity = ($existing?->quantity ?? 0) + $quantity;

        $this->ensureStock($product, $newQuantity);

        if ($existing) {
            $existing->update(['quantity' => $newQuantity]);
        } else {
            $cart->items()->create([
                'product_id' => $product->id,
                'quantity' => $quantity,
            ]);
        }

        return $cart->load('items.product.category');
    }

    public function update(User $user, CartItem $item, int $quantity): Cart
    {
        $this->ensureOwnership($user, $item);
        $this->ensureStock($item->product, $quantity);

        $item->update(['quantity' => $quantity]);

        return $this->forUser($user)->load('items.product.category');
    }

    public function remove(User $user, CartItem $item): Cart
    {
        $this->ensureOwnership($user, $item);
        $item->delete();

        return $this->forUser($user)->load('items.product.category');
    }

    public function clear(User $user): void
    {
        $this->forUser($user)->items()->delete();
    }

    public function summary(Cart $cart): array
    {
        $cart->loadMissing('items.product.category');

        $subtotal = $cart->items->sum(fn (CartItem $item): float => (float) $item->product->selling_price * $item->quantity);
        $shipping = $subtotal >= 500000 ? 0.0 : 15000.0;
        $itemCount = $cart->items->sum('quantity');

        return [
            'subtotal' => round($subtotal, 2),
            'shipping_cost' => $shipping,
            'discount' => 0.0,
            'total' => round($subtotal + $shipping, 2),
            'item_count' => $itemCount,
        ];
    }

    private function ensureOwnership(User $user, CartItem $item): void
    {
        if ($item->cart->user_id !== $user->id) {
            abort(403, 'Item keranjang bukan milik Anda.');
        }
    }

    private function ensureStock(Product $product, int $quantity): void
    {
        if ($quantity < 1) {
            throw ValidationException::withMessages([
                'quantity' => 'Jumlah minimal 1.',
            ]);
        }

        if (! $product->is_active) {
            throw ValidationException::withMessages([
                'quantity' => 'Produk tidak tersedia.',
            ]);
        }

        if ($product->stock < $quantity) {
            throw ValidationException::withMessages([
                'quantity' => "Stok {$product->name} hanya tersedia {$product->stock} {$product->unit}.",
            ]);
        }
    }
}
