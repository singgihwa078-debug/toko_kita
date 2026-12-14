<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\StoreSetting;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SaleService
{
    public function __construct(
        private readonly DocumentNumberService $documentNumbers,
        private readonly InventoryService $inventory,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, User $cashier): Sale
    {
        return DB::transaction(function () use ($data, $cashier): Sale {
            $items = collect($data['items'])->values();

            if ($items->isEmpty()) {
                throw ValidationException::withMessages(['items' => 'Tambahkan minimal satu produk.']);
            }

            $productIds = $items->pluck('product_id')->unique()->sort()->values();
            $products = Product::query()
                ->whereIn('id', $productIds)
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $subtotal = 0.0;
            $preparedItems = [];

            foreach ($items as $item) {
                $product = $products->get($item['product_id']);
                $quantity = (int) $item['quantity'];

                if (! $product) {
                    throw ValidationException::withMessages(['items' => 'Produk tidak ditemukan.']);
                }

                if (! $product->is_active) {
                    throw ValidationException::withMessages(['items' => "Produk {$product->name} tidak aktif."]);
                }

                if ($quantity < 1) {
                    throw ValidationException::withMessages(['items' => "Jumlah {$product->name} tidak valid."]);
                }

                if ($product->stock < $quantity) {
                    throw ValidationException::withMessages([
                        'items' => "Stok {$product->name} tidak mencukupi. Tersedia {$product->stock} {$product->unit}.",
                    ]);
                }

                $lineSubtotal = round((float) $product->selling_price * $quantity, 2);
                $subtotal += $lineSubtotal;

                $preparedItems[] = [
                    'product' => $product,
                    'quantity' => $quantity,
                    'unit_price' => (float) $product->selling_price,
                    'cost_price' => (float) $product->purchase_price,
                    'subtotal' => $lineSubtotal,
                ];
            }

            $discount = round((float) ($data['discount'] ?? 0), 2);

            if ($discount < 0 || $discount > $subtotal) {
                throw ValidationException::withMessages(['discount' => 'Diskon tidak valid.']);
            }

            $taxPercent = (float) StoreSetting::current()->tax_percent;
            $tax = round(($subtotal - $discount) * $taxPercent / 100, 2);
            $total = round($subtotal - $discount + $tax, 2);
            if (! isset($data['paid']) || ! is_numeric($data['paid'])) {
                throw ValidationException::withMessages(['paid' => 'Jumlah pembayaran wajib diisi.']);
            }

            $paid = round((float) $data['paid'], 2);

            if ($paid < $total) {
                throw ValidationException::withMessages(['paid' => 'Jumlah pembayaran kurang dari total.']);
            }

            $sale = Sale::query()->create([
                'invoice_number' => $this->documentNumbers->generate('INV', 'sales', 'invoice_number'),
                'customer_id' => $data['customer_id'] ?? null,
                'user_id' => $cashier->id,
                'sale_date' => now(),
                'subtotal' => $subtotal,
                'discount' => $discount,
                'tax' => $tax,
                'total' => $total,
                'paid' => $paid,
                'change' => round($paid - $total, 2),
                'payment_method' => $data['payment_method'],
                'status' => Sale::STATUS_COMPLETED,
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($preparedItems as $prepared) {
                $sale->details()->create([
                    'product_id' => $prepared['product']->id,
                    'quantity' => $prepared['quantity'],
                    'unit_price' => $prepared['unit_price'],
                    'cost_price' => $prepared['cost_price'],
                    'discount' => 0,
                    'subtotal' => $prepared['subtotal'],
                ]);

                $this->inventory->decrease(
                    $prepared['product'],
                    $prepared['quantity'],
                    StockMovement::TYPE_OUT,
                    $sale,
                    $cashier,
                    'Penjualan '.$sale->invoice_number,
                );
            }

            $sale->payments()->create([
                'method' => $data['payment_method'],
                'amount' => $total,
                'status' => Payment::STATUS_PAID,
                'reference' => $this->documentNumbers->generate('PAY', 'payments', 'reference'),
                'paid_at' => now(),
            ]);

            return $sale->load(['details.product.category', 'customer', 'user', 'payments']);
        });
    }

    public function cancel(Sale $sale, User $user): Sale
    {
        return DB::transaction(function () use ($sale, $user): Sale {
            $lockedSale = Sale::query()->lockForUpdate()->findOrFail($sale->id);

            if ($lockedSale->status === Sale::STATUS_CANCELLED) {
                return $lockedSale->load(['details.product', 'customer', 'user', 'payments']);
            }

            $lockedSale->load('details.product');

            foreach ($lockedSale->details as $detail) {
                $this->inventory->increase(
                    $detail->product,
                    $detail->quantity,
                    StockMovement::TYPE_RETURN,
                    $lockedSale,
                    $user,
                    'Pembatalan penjualan '.$lockedSale->invoice_number,
                );
            }

            $lockedSale->update(['status' => Sale::STATUS_CANCELLED]);
            $lockedSale->payments()->update(['status' => Payment::STATUS_REFUNDED]);

            return $lockedSale->load(['details.product', 'customer', 'user', 'payments']);
        });
    }
}
