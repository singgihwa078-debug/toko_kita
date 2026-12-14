<?php

namespace App\Services;

use App\Models\Product;
use App\Models\Purchase;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PurchaseService
{
    public function __construct(
        private readonly DocumentNumberService $documentNumbers,
        private readonly InventoryService $inventory,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, User $admin): Purchase
    {
        return DB::transaction(function () use ($data, $admin): Purchase {
            $items = collect($data['items'])->values();

            if ($items->isEmpty()) {
                throw ValidationException::withMessages(['items' => 'Tambahkan minimal satu produk.']);
            }

            $products = Product::query()
                ->whereIn('id', $items->pluck('product_id')->unique())
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $subtotal = 0.0;
            $preparedItems = [];

            foreach ($items as $item) {
                $product = $products->get($item['product_id']);
                $quantity = (int) $item['quantity'];
                $unitCost = round((float) $item['unit_cost'], 2);

                if (! $product) {
                    throw ValidationException::withMessages(['items' => 'Produk tidak ditemukan.']);
                }

                if ($quantity < 1 || $unitCost < 0) {
                    throw ValidationException::withMessages(['items' => 'Jumlah atau harga satuan tidak valid.']);
                }

                $lineSubtotal = round($unitCost * $quantity, 2);
                $subtotal += $lineSubtotal;

                $preparedItems[] = [
                    'product' => $product,
                    'quantity' => $quantity,
                    'unit_cost' => $unitCost,
                    'subtotal' => $lineSubtotal,
                ];
            }

            $discount = round((float) ($data['discount'] ?? 0), 2);

            if ($discount < 0 || $discount > $subtotal) {
                throw ValidationException::withMessages(['discount' => 'Diskon tidak valid.']);
            }

            $purchase = Purchase::query()->create([
                'invoice_number' => $this->documentNumbers->generate('PO', 'purchases', 'invoice_number'),
                'supplier_id' => $data['supplier_id'],
                'user_id' => $admin->id,
                'purchase_date' => $data['purchase_date'] ?? now()->toDateString(),
                'subtotal' => $subtotal,
                'discount' => $discount,
                'total' => round($subtotal - $discount, 2),
                'status' => 'received',
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($preparedItems as $prepared) {
                $purchase->details()->create([
                    'product_id' => $prepared['product']->id,
                    'quantity' => $prepared['quantity'],
                    'unit_cost' => $prepared['unit_cost'],
                    'subtotal' => $prepared['subtotal'],
                ]);

                $prepared['product']->update(['purchase_price' => $prepared['unit_cost']]);

                $this->inventory->increase(
                    $prepared['product'],
                    $prepared['quantity'],
                    StockMovement::TYPE_IN,
                    $purchase,
                    $admin,
                    'Pembelian '.$purchase->invoice_number,
                );
            }

            return $purchase->load(['details.product', 'supplier', 'user']);
        });
    }
}
