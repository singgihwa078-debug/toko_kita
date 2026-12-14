<?php

namespace Database\Factories;

use App\Models\Customer;
use App\Models\Order;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Order>
 */
class OrderFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $subtotal = fake()->numberBetween(50000, 1500000);

        return [
            'order_number' => 'ORD-'.now()->format('Ymd').'-'.Str::upper(Str::random(6)),
            'user_id' => User::factory()->customer(),
            'customer_id' => Customer::factory(),
            'status' => Order::STATUS_PROCESSING,
            'payment_status' => Order::PAYMENT_PAID,
            'subtotal' => $subtotal,
            'shipping_cost' => 0,
            'discount' => 0,
            'total' => $subtotal,
            'payment_method' => 'transfer',
            'shipping_address' => fake()->address(),
            'phone' => fake()->phoneNumber(),
            'notes' => null,
            'placed_at' => now(),
        ];
    }
}
