<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'store_name',
    'logo',
    'address',
    'phone',
    'email',
    'tax_percent',
    'currency',
    'receipt_footer',
    'low_stock_threshold',
])]
class StoreSetting extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'tax_percent' => 'decimal:2',
            'low_stock_threshold' => 'integer',
        ];
    }

    public static function current(): self
    {
        return self::query()->first() ?? self::query()->create([
            'store_name' => 'NexaStore',
            'address' => 'Jl. Merdeka No. 88, Jakarta',
            'phone' => '021-555-0199',
            'email' => 'hello@nexastore.id',
            'tax_percent' => 11,
            'currency' => 'IDR',
            'receipt_footer' => 'Terima kasih telah berbelanja di NexaStore.',
            'low_stock_threshold' => 5,
        ]);
    }
}
