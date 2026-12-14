<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreReturnRequest;
use App\Http\Resources\ProductReturnResource;
use App\Models\ProductReturn;
use App\Services\ReturnService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ReturnController extends Controller
{
    public function __construct(private readonly ReturnService $returns) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = ProductReturn::query()
            ->with(['customer', 'user', 'sale', 'order'])
            ->withCount('details');

        if ($search = trim((string) $request->input('search'))) {
            $query->where('return_number', 'like', "%{$search}%");
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('from')) {
            $query->whereDate('return_date', '>=', $request->date('from'));
        }

        if ($request->filled('to')) {
            $query->whereDate('return_date', '<=', $request->date('to'));
        }

        $returns = $query
            ->latest('return_date')
            ->latest('id')
            ->paginate(min(max($request->integer('per_page', 15), 1), 100));

        return ProductReturnResource::collection($returns);
    }

    public function store(StoreReturnRequest $request): JsonResponse
    {
        $productReturn = $this->returns->create($request->validated(), $request->user());

        return response()->json([
            'message' => 'Pengembalian barang berhasil dicatat dan stok telah dikembalikan.',
            'data' => new ProductReturnResource($productReturn),
        ], 201);
    }

    public function show(ProductReturn $productReturn): JsonResponse
    {
        return response()->json([
            'data' => new ProductReturnResource($productReturn->load([
                'details.product',
                'customer',
                'user',
                'sale',
                'order',
            ])),
        ]);
    }
}
