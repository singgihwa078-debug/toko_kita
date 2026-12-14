<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\AdjustStockRequest;
use App\Http\Requests\StockInOutRequest;
use App\Http\Resources\ProductResource;
use App\Http\Resources\StockMovementResource;
use App\Models\Product;
use App\Models\StockMovement;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class StockController extends Controller
{
    public function __construct(private readonly InventoryService $inventory) {}

    public function index(Request $request): JsonResponse
    {
        $query = Product::query()->with('category');

        if ($search = trim((string) $request->input('search'))) {
            $query->where(function ($builder) use ($search): void {
                $builder->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%");
            });
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->integer('category_id'));
        }

        if ($request->boolean('low_stock')) {
            $query->lowStock();
        }

        $products = $query
            ->orderBy('stock')
            ->orderBy('name')
            ->paginate(min(max($request->integer('per_page', 20), 1), 100));

        $aggregate = Product::query()
            ->selectRaw('COALESCE(SUM(stock), 0) as units, COALESCE(SUM(stock * purchase_price), 0) as inventory_value')
            ->first();

        return response()->json([
            'data' => ProductResource::collection($products)->resolve($request),
            'meta' => [
                'current_page' => $products->currentPage(),
                'last_page' => $products->lastPage(),
                'per_page' => $products->perPage(),
                'total' => $products->total(),
            ],
            'summary' => [
                'total_products' => Product::query()->count(),
                'total_units' => (int) $aggregate->units,
                'inventory_value' => (float) $aggregate->inventory_value,
                'low_stock_count' => Product::query()->active()->lowStock()->count(),
                'out_of_stock_count' => Product::query()->where('stock', '<=', 0)->count(),
            ],
        ]);
    }

    public function movements(Request $request): AnonymousResourceCollection
    {
        $query = StockMovement::query()->with(['product.category', 'user']);

        if ($request->filled('type')) {
            $query->where('type', $request->input('type'));
        }

        if ($request->filled('product_id')) {
            $query->where('product_id', $request->integer('product_id'));
        }

        if ($search = trim((string) $request->input('search'))) {
            $query->where(function ($builder) use ($search): void {
                $builder->where('notes', 'like', "%{$search}%")
                    ->orWhereHas('product', fn ($productQuery) => $productQuery->where('name', 'like', "%{$search}%"));
            });
        }

        if ($request->filled('from')) {
            $query->whereDate('created_at', '>=', $request->date('from'));
        }

        if ($request->filled('to')) {
            $query->whereDate('created_at', '<=', $request->date('to'));
        }

        $movements = $query
            ->latest('created_at')
            ->latest('id')
            ->paginate(min(max($request->integer('per_page', 20), 1), 100));

        return StockMovementResource::collection($movements);
    }

    public function adjust(AdjustStockRequest $request): JsonResponse
    {
        $movement = DB::transaction(function () use ($request): StockMovement {
            $product = Product::query()->lockForUpdate()->findOrFail($request->integer('product_id'));

            return $this->inventory->adjust(
                $product,
                $request->integer('new_stock'),
                $request->user(),
                $request->input('notes'),
            );
        });

        return response()->json([
            'message' => 'Stok berhasil disesuaikan.',
            'data' => new StockMovementResource($movement->load(['product.category', 'user'])),
        ]);
    }

    public function stockIn(StockInOutRequest $request): JsonResponse
    {
        $movement = DB::transaction(function () use ($request): StockMovement {
            $product = Product::query()->lockForUpdate()->findOrFail($request->integer('product_id'));

            return $this->inventory->increase(
                $product,
                $request->integer('quantity'),
                StockMovement::TYPE_IN,
                null,
                $request->user(),
                $request->input('notes') ?: 'Stok masuk manual',
            );
        });

        return response()->json([
            'message' => 'Stok masuk berhasil dicatat.',
            'data' => new StockMovementResource($movement->load(['product.category', 'user'])),
        ]);
    }

    public function stockOut(StockInOutRequest $request): JsonResponse
    {
        $movement = DB::transaction(function () use ($request): StockMovement {
            $product = Product::query()->lockForUpdate()->findOrFail($request->integer('product_id'));

            return $this->inventory->decrease(
                $product,
                $request->integer('quantity'),
                StockMovement::TYPE_OUT,
                null,
                $request->user(),
                $request->input('notes') ?: 'Stok keluar manual',
            );
        });

        return response()->json([
            'message' => 'Stok keluar berhasil dicatat.',
            'data' => new StockMovementResource($movement->load(['product.category', 'user'])),
        ]);
    }
}
