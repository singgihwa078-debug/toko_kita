<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSaleRequest;
use App\Http\Resources\ProductResource;
use App\Http\Resources\SaleResource;
use App\Models\Product;
use App\Models\Sale;
use App\Services\SaleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SaleController extends Controller
{
    public function __construct(private readonly SaleService $sales) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Sale::query()->with(['customer', 'user'])->withCount('details');

        if ($search = trim((string) $request->input('search'))) {
            $query->where('invoice_number', 'like', "%{$search}%");
        }

        if ($request->filled('payment_method')) {
            $query->where('payment_method', $request->input('payment_method'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('from')) {
            $query->whereDate('sale_date', '>=', $request->date('from'));
        }

        if ($request->filled('to')) {
            $query->whereDate('sale_date', '<=', $request->date('to'));
        }

        $sales = $query
            ->latest('sale_date')
            ->latest('id')
            ->paginate(min(max($request->integer('per_page', 15), 1), 100));

        return SaleResource::collection($sales);
    }

    public function store(StoreSaleRequest $request): JsonResponse
    {
        $sale = $this->sales->create($request->validated(), $request->user());

        return response()->json([
            'message' => 'Transaksi penjualan berhasil disimpan.',
            'data' => new SaleResource($sale),
        ], 201);
    }

    public function show(Sale $sale): JsonResponse
    {
        return response()->json([
            'data' => new SaleResource($sale->load(['details.product.category', 'customer', 'user', 'payments'])),
        ]);
    }

    public function cancel(Sale $sale, Request $request): JsonResponse
    {
        $sale = $this->sales->cancel($sale, $request->user());

        return response()->json([
            'message' => 'Transaksi berhasil dibatalkan dan stok dikembalikan.',
            'data' => new SaleResource($sale),
        ]);
    }

    public function products(): AnonymousResourceCollection
    {
        $products = Product::query()
            ->active()
            ->with('category')
            ->orderBy('name')
            ->get();

        return ProductResource::collection($products);
    }
}
