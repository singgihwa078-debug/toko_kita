<?php

namespace App\Services;

use App\Models\Order;
use App\Models\ProductReturn;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReturnService
{
    public function __construct(
        private readonly DocumentNumberService $documentNumbers,
        private readonly InventoryService $inventory,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, User $admin): ProductReturn
    {
        return DB::transaction(function () use ($data, $admin): ProductReturn {
            $sale = isset($data['sale_id']) ? Sale::query()->lockForUpdate()->find($data['sale_id']) : null;
            $order = isset($data['order_id']) ? Order::query()->lockForUpdate()->find($data['order_id']) : null;

            if (! $sale && ! $order) {
                throw ValidationException::withMessages(['sale_id' => 'Pilih transaksi penjualan atau pesanan.']);
            }

            if ($sale && $sale->status === Sale::STATUS_CANCELLED) {
                throw ValidationException::withMessages(['sale_id' => 'Transaksi yang dibatalkan tidak dapat dikembalikan.']);
            }

            if ($order && $order->status === Order::STATUS_CANCELLED) {
                throw ValidationException::withMessages(['order_id' => 'Pesanan yang dibatalkan tidak dapat dikembalikan.']);
            }

            $sourceDetails = $sale
                ? $sale->details()->with('product')->get()
                : $order->details()->with('product')->get();

            $alreadyReturned = $this->returnedQuantities($sale, $order);
            $requestedItems = collect($data['items'])->values();

            if ($requestedItems->isEmpty()) {
                throw ValidationException::withMessages(['items' => 'Pilih minimal satu produk untuk dikembalikan.']);
            }

            $total = 0.0;
            $preparedItems = [];

            foreach ($requestedItems as $item) {
                $quantity = (int) $item['quantity'];
                $detail = $sourceDetails->firstWhere('product_id', (int) $item['product_id']);

                if (! $detail) {
                    throw ValidationException::withMessages(['items' => 'Produk tidak ditemukan pada transaksi ini.']);
                }

                if ($quantity < 1) {
                    throw ValidationException::withMessages(['items' => 'Jumlah pengembalian tidak valid.']);
                }

                $soldQuantity = (int) $detail->quantity;
                $returnedQuantity = (int) ($alreadyReturned[$detail->product_id] ?? 0);
                $available = $soldQuantity - $returnedQuantity;

                if ($quantity > $available) {
                    throw ValidationException::withMessages([
                        'items' => "Jumlah pengembalian {$detail->product->name} melebihi yang tersedia ({$available}).",
                    ]);
                }

                $subtotal = round((float) $detail->unit_price * $quantity, 2);
                $total += $subtotal;

                $preparedItems[] = [
                    'product' => $detail->product,
                    'quantity' => $quantity,
                    'unit_price' => (float) $detail->unit_price,
                    'subtotal' => $subtotal,
                ];
            }

            $productReturn = ProductReturn::query()->create([
                'return_number' => $this->documentNumbers->generate('RET', 'returns', 'return_number'),
                'sale_id' => $sale?->id,
                'order_id' => $order?->id,
                'customer_id' => $sale?->customer_id ?? $order?->customer_id,
                'user_id' => $admin->id,
                'reason' => $data['reason'],
                'total' => $total,
                'status' => ProductReturn::STATUS_COMPLETED,
                'return_date' => now(),
            ]);

            foreach ($preparedItems as $prepared) {
                $productReturn->details()->create([
                    'product_id' => $prepared['product']->id,
                    'quantity' => $prepared['quantity'],
                    'unit_price' => $prepared['unit_price'],
                    'subtotal' => $prepared['subtotal'],
                ]);

                $this->inventory->increase(
                    $prepared['product'],
                    $prepared['quantity'],
                    StockMovement::TYPE_RETURN,
                    $productReturn,
                    $admin,
                    'Pengembalian '.$productReturn->return_number,
                );
            }

            return $productReturn->load(['details.product', 'sale', 'order', 'customer', 'user']);
        });
    }

    /**
     * @return array<int, int>
     */
    private function returnedQuantities(?Sale $sale, ?Order $order): array
    {
        $returns = ProductReturn::query()
            ->when($sale, fn ($query) => $query->where('sale_id', $sale->id))
            ->when($order, fn ($query) => $query->where('order_id', $order->id))
            ->with('details')
            ->get();

        return $returns
            ->flatMap(fn (ProductReturn $return) => $return->details)
            ->groupBy('product_id')
            ->map(fn (Collection $details): int => (int) $details->sum('quantity'))
            ->all();
    }
}
