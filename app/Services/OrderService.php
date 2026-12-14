<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderService
{
    public const SHIPPING_FLAT = 15000.0;

    public const FREE_SHIPPING_MIN = 500000.0;

    public function __construct(
        private readonly DocumentNumberService $documentNumbers,
        private readonly InventoryService $inventory,
        private readonly CartService $carts,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function createFromCart(User $user, array $data): Order
    {
        return DB::transaction(function () use ($user, $data): Order {
            $cart = Cart::query()
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if (! $cart) {
                throw ValidationException::withMessages(['cart' => 'Keranjang masih kosong.']);
            }

            $cart->load('items.product');

            if ($cart->items->isEmpty()) {
                throw ValidationException::withMessages(['cart' => 'Keranjang masih kosong.']);
            }

            $products = Product::query()
                ->whereIn('id', $cart->items->pluck('product_id'))
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $subtotal = 0.0;
            $preparedItems = [];

            foreach ($cart->items as $item) {
                $product = $products->get($item->product_id);

                if (! $product || ! $product->is_active) {
                    throw ValidationException::withMessages([
                        'cart' => 'Salah satu produk di keranjang sudah tidak tersedia.',
                    ]);
                }

                if ($product->stock < $item->quantity) {
                    throw ValidationException::withMessages([
                        'cart' => "Stok {$product->name} hanya tersedia {$product->stock} {$product->unit}.",
                    ]);
                }

                $lineSubtotal = round((float) $product->selling_price * $item->quantity, 2);
                $subtotal += $lineSubtotal;

                $preparedItems[] = [
                    'product' => $product,
                    'quantity' => $item->quantity,
                    'unit_price' => (float) $product->selling_price,
                    'cost_price' => (float) $product->purchase_price,
                    'subtotal' => $lineSubtotal,
                ];
            }

            $shippingCost = $subtotal >= self::FREE_SHIPPING_MIN ? 0.0 : self::SHIPPING_FLAT;
            $total = round($subtotal + $shippingCost, 2);

            $customer = Customer::query()->firstOrCreate(
                ['user_id' => $user->id],
                [
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone ?? $data['phone'] ?? null,
                    'address' => $data['shipping_address'],
                ],
            );

            $order = Order::query()->create([
                'order_number' => $this->documentNumbers->generate('ORD', 'orders', 'order_number'),
                'user_id' => $user->id,
                'customer_id' => $customer->id,
                'status' => Order::STATUS_PENDING,
                'payment_status' => Order::PAYMENT_UNPAID,
                'subtotal' => $subtotal,
                'shipping_cost' => $shippingCost,
                'discount' => 0,
                'total' => $total,
                'payment_method' => $data['payment_method'] ?? null,
                'shipping_address' => $data['shipping_address'],
                'phone' => $data['phone'] ?? $user->phone,
                'notes' => $data['notes'] ?? null,
                'placed_at' => now(),
            ]);

            foreach ($preparedItems as $prepared) {
                $order->details()->create([
                    'product_id' => $prepared['product']->id,
                    'product_name' => $prepared['product']->name,
                    'sku' => $prepared['product']->sku,
                    'quantity' => $prepared['quantity'],
                    'unit_price' => $prepared['unit_price'],
                    'cost_price' => $prepared['cost_price'],
                    'subtotal' => $prepared['subtotal'],
                ]);

                $this->inventory->decrease(
                    $prepared['product'],
                    $prepared['quantity'],
                    StockMovement::TYPE_OUT,
                    $order,
                    $user,
                    'Pesanan online '.$order->order_number,
                );
            }

            $this->carts->clear($user);

            return $order->load(['details.product', 'customer', 'user', 'payments']);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function pay(Order $order, User $user, array $data): Order
    {
        return DB::transaction(function () use ($order, $data): Order {
            $lockedOrder = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($lockedOrder->status === Order::STATUS_CANCELLED) {
                throw ValidationException::withMessages(['order' => 'Pesanan sudah dibatalkan.']);
            }

            if ($lockedOrder->payment_status === Order::PAYMENT_PAID) {
                throw ValidationException::withMessages(['order' => 'Pesanan sudah dibayar.']);
            }

            $lockedOrder->payments()->create([
                'method' => $data['method'],
                'amount' => $lockedOrder->total,
                'status' => Payment::STATUS_PAID,
                'reference' => $this->documentNumbers->generate('PAY', 'payments', 'reference'),
                'paid_at' => now(),
            ]);

            $lockedOrder->update([
                'payment_method' => $data['method'],
                'payment_status' => Order::PAYMENT_PAID,
                'status' => Order::STATUS_PROCESSING,
            ]);

            return $lockedOrder->load(['details.product', 'customer', 'user', 'payments']);
        });
    }

    /**
     * Menandai pesanan lunas berdasarkan notifikasi payment gateway (idempotent).
     */
    public function markPaidByGateway(Order $order, string $paymentMethod, string $reference): Order
    {
        return DB::transaction(function () use ($order, $paymentMethod, $reference): Order {
            $lockedOrder = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($lockedOrder->payment_status === Order::PAYMENT_PAID || $lockedOrder->status === Order::STATUS_CANCELLED) {
                return $lockedOrder->load(['details.product', 'customer', 'user', 'payments']);
            }

            $pendingPayment = $lockedOrder->payments()
                ->where('status', Payment::STATUS_PENDING)
                ->where('reference', $reference)
                ->first();

            if ($pendingPayment) {
                $pendingPayment->update([
                    'method' => $paymentMethod !== '' ? $paymentMethod : $pendingPayment->method,
                    'status' => Payment::STATUS_PAID,
                    'paid_at' => now(),
                ]);
            } else {
                $lockedOrder->payments()->create([
                    'method' => $paymentMethod !== '' ? $paymentMethod : 'duitku',
                    'amount' => $lockedOrder->total,
                    'status' => Payment::STATUS_PAID,
                    'reference' => $reference !== ''
                        ? $reference
                        : $this->documentNumbers->generate('PAY', 'payments', 'reference'),
                    'paid_at' => now(),
                ]);
            }

            $updates = [
                'payment_method' => $paymentMethod !== '' ? $paymentMethod : $lockedOrder->payment_method,
                'payment_status' => Order::PAYMENT_PAID,
            ];

            if ($lockedOrder->status === Order::STATUS_PENDING) {
                $updates['status'] = Order::STATUS_PROCESSING;
            }

            $lockedOrder->update($updates);

            return $lockedOrder->load(['details.product', 'customer', 'user', 'payments']);
        });
    }

    public function cancel(Order $order, ?User $user = null): Order
    {
        return DB::transaction(function () use ($order, $user): Order {
            $lockedOrder = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($lockedOrder->status === Order::STATUS_CANCELLED) {
                return $lockedOrder->load(['details.product', 'customer', 'user', 'payments']);
            }

            if ($lockedOrder->status === Order::STATUS_COMPLETED) {
                throw ValidationException::withMessages(['order' => 'Pesanan yang sudah selesai tidak dapat dibatalkan.']);
            }

            $lockedOrder->load('details.product');

            foreach ($lockedOrder->details as $detail) {
                if ($detail->product) {
                    $this->inventory->increase(
                        $detail->product,
                        $detail->quantity,
                        StockMovement::TYPE_RETURN,
                        $lockedOrder,
                        $user,
                        'Pembatalan pesanan '.$lockedOrder->order_number,
                    );
                }
            }

            $wasPaid = $lockedOrder->payment_status === Order::PAYMENT_PAID;

            $lockedOrder->update([
                'status' => Order::STATUS_CANCELLED,
                'payment_status' => $wasPaid ? Order::PAYMENT_REFUNDED : Order::PAYMENT_FAILED,
            ]);

            if ($wasPaid) {
                $lockedOrder->payments()->update(['status' => Payment::STATUS_REFUNDED]);
            }

            return $lockedOrder->load(['details.product', 'customer', 'user', 'payments']);
        });
    }

    public function updateStatus(Order $order, string $status): Order
    {
        if ($status === Order::STATUS_CANCELLED) {
            return $this->cancel($order);
        }

        $allowed = [
            Order::STATUS_PENDING,
            Order::STATUS_PROCESSING,
            Order::STATUS_SHIPPED,
            Order::STATUS_COMPLETED,
        ];

        if (! in_array($status, $allowed, true)) {
            throw ValidationException::withMessages(['status' => 'Status pesanan tidak valid.']);
        }

        if (in_array($status, [Order::STATUS_SHIPPED, Order::STATUS_COMPLETED], true) && ! $order->isPaid()) {
            throw ValidationException::withMessages(['status' => 'Pesanan harus dibayar terlebih dahulu.']);
        }

        $order->update(['status' => $status]);

        return $order->load(['details.product', 'customer', 'user', 'payments']);
    }
}
