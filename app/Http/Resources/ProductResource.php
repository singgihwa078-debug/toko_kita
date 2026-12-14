<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProductResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'category_id' => $this->category_id,
            'supplier_id' => $this->supplier_id,
            'sku' => $this->sku,
            'barcode' => $this->barcode,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'image' => $this->image && ! Str::startsWith($this->image, ['http://', 'https://', '/'])
                ? Storage::disk('public')->url($this->image)
                : $this->image,
            'purchase_price' => $this->when(
                $request->user()?->isAdmin() ?? false,
                fn () => (float) $this->purchase_price,
            ),
            'selling_price' => (float) $this->selling_price,
            'stock' => (int) $this->stock,
            'min_stock' => (int) $this->min_stock,
            'unit' => $this->unit,
            'is_active' => $this->is_active,
            'is_low_stock' => $this->isLowStock(),
            'category' => new CategoryResource($this->whenLoaded('category')),
            'supplier' => new SupplierResource($this->whenLoaded('supplier')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
