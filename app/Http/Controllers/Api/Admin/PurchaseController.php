<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePurchaseRequest;
use App\Http\Resources\PurchaseResource;
use App\Models\Purchase;
use App\Services\PurchaseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PurchaseController extends Controller
{
    public function __construct(private readonly PurchaseService $purchases) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Purchase::query()->with(['supplier', 'user'])->withCount('details');

        if ($search = trim((string) $request->input('search'))) {
            $query->where('invoice_number', 'like', "%{$search}%");
        }

        if ($request->filled('supplier_id')) {
            $query->where('supplier_id', $request->integer('supplier_id'));
        }

        if ($request->filled('from')) {
            $query->whereDate('purchase_date', '>=', $request->date('from'));
        }

        if ($request->filled('to')) {
            $query->whereDate('purchase_date', '<=', $request->date('to'));
        }

        $purchases = $query
            ->latest('purchase_date')
            ->latest('id')
            ->paginate(min(max($request->integer('per_page', 15), 1), 100));

        return PurchaseResource::collection($purchases);
    }

    public function store(StorePurchaseRequest $request): JsonResponse
    {
        $purchase = $this->purchases->create($request->validated(), $request->user());

        return response()->json([
            'message' => 'Pembelian berhasil disimpan dan stok telah ditambahkan.',
            'data' => new PurchaseResource($purchase),
        ], 201);
    }

    public function show(Purchase $purchase): JsonResponse
    {
        return response()->json([
            'data' => new PurchaseResource($purchase->load(['details.product', 'supplier', 'user'])),
        ]);
    }
}
