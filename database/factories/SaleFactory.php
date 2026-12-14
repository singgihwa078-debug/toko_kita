<?php

namespace Database\Factories;

use App\Models\Customer;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Sale>
 */
class SaleFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $subtotal = fake()->numberBetween(20000, 1000000);
        $tax = round($subtotal * 0.11, 2);
        $total = $subtotal + $tax;

        return [
            'invoice_number' => 'INV-'.now()->format('Ymd').'-'.Str::upper(Str::random(6)),
            'customer_id' => Customer::factory(),
            'user_id' => User::factory()->admin(),
            'sale_date' => now(),
            'subtotal' => $subtotal,
            'discount' => 0,
            'tax' => $tax,
            'total' => $total,
            'paid' => $total,
            'change' => 0,
            'payment_method' => 'cash',
            'status' => Sale::STATUS_COMPLETED,
            'notes' => null,
        ];
    }
}
