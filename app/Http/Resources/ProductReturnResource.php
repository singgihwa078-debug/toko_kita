<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductReturnResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'return_number' => $this->return_number,
            'sale_id' => $this->sale_id,
            'sale' => $this->whenLoaded('sale', fn (): ?array => $this->sale ? [
                'id' => $this->sale->id,
                'invoice_number' => $this->sale->invoice_number,
            ] : null),
            'order_id' => $this->order_id,
            'order' => $this->whenLoaded('order', fn (): ?array => $this->order ? [
                'id' => $this->order->id,
                'order_number' => $this->order->order_number,
            ] : null),
            'customer_id' => $this->customer_id,
            'customer' => new CustomerResource($this->whenLoaded('customer')),
            'user' => new UserResource($this->whenLoaded('user')),
            'reason' => $this->reason,
            'total' => (float) $this->total,
            'status' => $this->status,
            'return_date' => $this->return_date?->toIso8601String(),
            'details' => $this->whenLoaded('details', fn () => $this->details->map(fn ($detail): array => [
                'id' => $detail->id,
                'product_id' => $detail->product_id,
                'product_name' => $detail->product?->name,
                'sku' => $detail->product?->sku,
                'quantity' => (int) $detail->quantity,
                'unit_price' => (float) $detail->unit_price,
                'subtotal' => (float) $detail->subtotal,
            ])),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
