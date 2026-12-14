<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StoreSettingResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'store_name' => $this->store_name,
            'logo' => $this->logo,
            'address' => $this->address,
            'phone' => $this->phone,
            'email' => $this->email,
            'tax_percent' => (float) $this->tax_percent,
            'currency' => $this->currency,
            'receipt_footer' => $this->receipt_footer,
            'low_stock_threshold' => (int) $this->low_stock_threshold,
        ];
    }
}
