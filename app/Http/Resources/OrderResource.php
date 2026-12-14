<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'user_id' => $this->user_id,
            'user' => new UserResource($this->whenLoaded('user')),
            'customer_id' => $this->customer_id,
            'customer' => new CustomerResource($this->whenLoaded('customer')),
            'status' => $this->status,
            'payment_status' => $this->payment_status,
            'subtotal' => (float) $this->subtotal,
            'shipping_cost' => (float) $this->shipping_cost,
            'discount' => (float) $this->discount,
            'total' => (float) $this->total,
            'payment_method' => $this->payment_method,
            'shipping_address' => $this->shipping_address,
            'phone' => $this->phone,
            'notes' => $this->notes,
            'placed_at' => $this->placed_at?->toIso8601String(),
            'details' => $this->whenLoaded('details', fn () => $this->details->map(fn ($detail): array => [
                'id' => $detail->id,
                'product_id' => $detail->product_id,
                'product_name' => $detail->product_name,
                'sku' => $detail->sku,
                'quantity' => (int) $detail->quantity,
                'unit_price' => (float) $detail->unit_price,
                'cost_price' => (float) $detail->cost_price,
                'subtotal' => (float) $detail->subtotal,
            ])),
            'payments' => $this->whenLoaded('payments', fn () => $this->payments->map(fn ($payment): array => [
                'id' => $payment->id,
                'method' => $payment->method,
                'amount' => (float) $payment->amount,
                'status' => $payment->status,
                'reference' => $payment->reference,
                'paid_at' => $payment->paid_at?->toIso8601String(),
            ])),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
