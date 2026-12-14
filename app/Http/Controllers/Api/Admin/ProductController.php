<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class ProductController extends Controller
{
    public function __construct(private readonly InventoryService $inventory) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Product::query()->with(['category', 'supplier']);

        if ($search = trim((string) $request->input('search'))) {
            $query->where(function ($builder) use ($search): void {
                $builder->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('barcode', 'like', "%{$search}%");
            });
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->integer('category_id'));
        }

        if ($request->input('status') === 'active') {
            $query->where('is_active', true);
        } elseif ($request->input('status') === 'inactive') {
            $query->where('is_active', false);
        }

        if ($request->boolean('low_stock')) {
            $query->lowStock();
        }

        $sort = in_array($request->input('sort'), ['name', 'stock', 'selling_price', 'created_at'], true)
            ? $request->input('sort')
            : 'created_at';
        $direction = $request->input('direction') === 'asc' ? 'asc' : 'desc';

        $products = $query
            ->orderBy($sort, $direction)
            ->orderBy('id', 'desc')
            ->paginate(min(max($request->integer('per_page', 10), 1), 100));

        return ProductResource::collection($products);
    }

    public function store(ProductRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $initialStock = (int) ($validated['stock'] ?? 0);
        $user = $request->user();
        $imageFile = $request->file('image');
        $imagePath = $imageFile?->store('products', 'public');

        if ($imageFile && ! $imagePath) {
            return response()->json(['message' => 'Foto produk gagal diunggah.'], 422);
        }

        try {
            $product = DB::transaction(function () use ($validated, $initialStock, $user, $imagePath): Product {
                $product = Product::query()->create([
                    ...Arr::except($validated, ['stock', 'image']),
                    'image' => $imagePath,
                    'stock' => 0,
                    'is_active' => $validated['is_active'] ?? true,
                ]);

                if ($initialStock > 0) {
                    $this->inventory->increase(
                        $product,
                        $initialStock,
                        'in',
                        null,
                        $user,
                        'Stok awal produk',
                    );
                }

                return $product;
            });
        } catch (Throwable $exception) {
            if ($imagePath) {
                Storage::disk('public')->delete($imagePath);
            }

            throw $exception;
        }

        return response()->json([
            'message' => 'Produk berhasil ditambahkan.',
            'data' => new ProductResource($product->load(['category', 'supplier'])),
        ], 201);
    }

    public function show(Product $product): JsonResponse
    {
        return response()->json([
            'data' => new ProductResource($product->load(['category', 'supplier'])),
        ]);
    }

    public function update(ProductRequest $request, Product $product): JsonResponse
    {
        $validated = $request->validated();
        $data = Arr::except($validated, ['stock', 'image']);
        $oldImagePath = $product->image;
        $imageFile = $request->file('image');
        $imagePath = $imageFile?->store('products', 'public');

        if ($imageFile && ! $imagePath) {
            return response()->json(['message' => 'Foto produk gagal diunggah.'], 422);
        }

        if ($imagePath) {
            $data['image'] = $imagePath;
        }

        if ($product->name !== $validated['name']) {
            $data['slug'] = Str::slug($validated['name']).'-'.Str::lower(Str::random(5));
        }

        try {
            $product->update($data);
        } catch (Throwable $exception) {
            if ($imagePath) {
                Storage::disk('public')->delete($imagePath);
            }

            throw $exception;
        }

        if ($imagePath) {
            $this->deleteStoredImage($oldImagePath);
        }

        return response()->json([
            'message' => 'Produk berhasil diperbarui.',
            'data' => new ProductResource($product->fresh()->load(['category', 'supplier'])),
        ]);
    }

    public function destroy(Product $product): JsonResponse
    {
        $isUsed = $product->saleDetails()->exists()
            || $product->purchaseDetails()->exists()
            || $product->orderDetails()->exists()
            || $product->returnDetails()->exists()
            || $product->stockMovements()->exists();

        if ($isUsed) {
            $product->update(['is_active' => false]);

            return response()->json([
                'message' => 'Produk sudah memiliki riwayat transaksi, sehingga dinonaktifkan alih-alih dihapus.',
            ]);
        }

        $product->cartItems()->delete();
        $product->delete();
        $this->deleteStoredImage($product->image);

        return response()->json(['message' => 'Produk berhasil dihapus.']);
    }

    public function toggle(Product $product): JsonResponse
    {
        $product->update(['is_active' => ! $product->is_active]);

        return response()->json([
            'message' => $product->is_active ? 'Produk diaktifkan.' : 'Produk dinonaktifkan.',
            'data' => new ProductResource($product->fresh()->load(['category', 'supplier'])),
        ]);
    }

    private function deleteStoredImage(?string $image): void
    {
        if ($image && ! Str::startsWith($image, ['http://', 'https://', '/'])) {
            Storage::disk('public')->delete($image);
        }
    }
}
