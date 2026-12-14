<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\Product;
use App\Models\Supplier;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $purchasePrice = fake()->numberBetween(10000, 500000);
        $name = fake()->unique()->words(3, true);

        return [
            'category_id' => Category::factory(),
            'supplier_id' => Supplier::factory(),
            'sku' => 'NX-'.Str::upper(Str::random(8)),
            'name' => Str::title($name),
            'slug' => Str::slug($name).'-'.Str::lower(Str::random(5)),
            'description' => fake()->paragraph(),
            'image' => null,
            'purchase_price' => $purchasePrice,
            'selling_price' => $purchasePrice + fake()->numberBetween(5000, 150000),
            'stock' => fake()->numberBetween(0, 100),
            'min_stock' => 5,
            'unit' => 'pcs',
            'is_active' => true,
        ];
    }
}
