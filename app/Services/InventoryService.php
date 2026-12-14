<?php

namespace App\Services;

use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\ValidationException;

class InventoryService
{
    public function increase(
        Product $product,
        int $quantity,
        string $type,
        ?Model $reference = null,
        ?User $user = null,
        ?string $notes = null,
    ): StockMovement {
        $this->ensurePositiveQuantity($quantity);

        $stockBefore = (int) $product->stock;
        $stockAfter = $stockBefore + $quantity;

        $product->update(['stock' => $stockAfter]);

        return $this->record($product, $type, $quantity, $stockBefore, $stockAfter, $reference, $user, $notes);
    }

    public function decrease(
        Product $product,
        int $quantity,
        string $type,
        ?Model $reference = null,
        ?User $user = null,
        ?string $notes = null,
    ): StockMovement {
        $this->ensurePositiveQuantity($quantity);

        $stockBefore = (int) $product->stock;

        if ($stockBefore < $quantity) {
            throw ValidationException::withMessages([
                'items' => "Stok {$product->name} tidak mencukupi. Tersedia {$stockBefore} {$product->unit}.",
            ]);
        }

        $stockAfter = $stockBefore - $quantity;

        $product->update(['stock' => $stockAfter]);

        return $this->record($product, $type, $quantity, $stockBefore, $stockAfter, $reference, $user, $notes);
    }

    public function adjust(Product $product, int $newStock, User $user, ?string $notes = null): StockMovement
    {
        if ($newStock < 0) {
            throw ValidationException::withMessages([
                'stock' => 'Stok tidak boleh negatif.',
            ]);
        }

        $stockBefore = (int) $product->stock;
        $difference = $newStock - $stockBefore;

        $product->update(['stock' => $newStock]);

        return $this->record(
            $product,
            StockMovement::TYPE_ADJUSTMENT,
            abs($difference),
            $stockBefore,
            $newStock,
            null,
            $user,
            $notes ?: 'Penyesuaian stok manual',
        );
    }

    private function record(
        Product $product,
        string $type,
        int $quantity,
        int $stockBefore,
        int $stockAfter,
        ?Model $reference,
        ?User $user,
        ?string $notes,
    ): StockMovement {
        return $product->stockMovements()->create([
            'user_id' => $user?->id,
            'type' => $type,
            'quantity' => $quantity,
            'stock_before' => $stockBefore,
            'stock_after' => $stockAfter,
            'reference_type' => $reference?->getMorphClass(),
            'reference_id' => $reference?->getKey(),
            'notes' => $notes,
        ]);
    }

    private function ensurePositiveQuantity(int $quantity): void
    {
        if ($quantity < 1) {
            throw ValidationException::withMessages([
                'quantity' => 'Jumlah harus lebih dari nol.',
            ]);
        }
    }
}
