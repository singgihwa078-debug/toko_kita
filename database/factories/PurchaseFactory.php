<?php

namespace Database\Factories;

use App\Models\Purchase;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Purchase>
 */
class PurchaseFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $subtotal = fake()->numberBetween(100000, 5000000);

        return [
            'invoice_number' => 'PO-'.now()->format('Ymd').'-'.Str::upper(Str::random(6)),
            'supplier_id' => Supplier::factory(),
            'user_id' => User::factory()->admin(),
            'purchase_date' => now()->toDateString(),
            'subtotal' => $subtotal,
            'discount' => 0,
            'total' => $subtotal,
            'status' => 'received',
            'notes' => null,
        ];
    }
}
