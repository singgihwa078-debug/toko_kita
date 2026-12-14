<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\CustomerResource;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class CustomerController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Customer::query()->withCount(['orders', 'sales']);

        if ($search = trim((string) $request->input('search'))) {
            $query->where(function ($builder) use ($search): void {
                $builder->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $customers = $query
            ->orderBy('name')
            ->paginate(min(max($request->integer('per_page', 20), 1), 100));

        return CustomerResource::collection($customers);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['nullable', 'email', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'user_id' => ['nullable', 'integer', 'exists:users,id', Rule::unique('customers', 'user_id')],
        ]);

        $customer = Customer::query()->create($validated);

        return response()->json([
            'message' => 'Pelanggan berhasil ditambahkan.',
            'data' => new CustomerResource($customer->loadCount(['orders', 'sales'])),
        ], 201);
    }

    public function show(Customer $customer): JsonResponse
    {
        $customer->loadCount(['orders', 'sales']);
        $customer->load([
            'orders' => fn ($query) => $query->latest('placed_at')->limit(5),
            'sales' => fn ($query) => $query->latest('sale_date')->limit(5),
        ]);

        return response()->json([
            'data' => new CustomerResource($customer),
            'recent_orders' => $customer->orders->map(fn ($order): array => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'total' => (float) $order->total,
                'status' => $order->status,
                'payment_status' => $order->payment_status,
                'placed_at' => $order->placed_at?->toIso8601String(),
            ]),
            'recent_sales' => $customer->sales->map(fn ($sale): array => [
                'id' => $sale->id,
                'invoice_number' => $sale->invoice_number,
                'total' => (float) $sale->total,
                'status' => $sale->status,
                'sale_date' => $sale->sale_date?->toIso8601String(),
            ]),
        ]);
    }

    public function update(Request $request, Customer $customer): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['nullable', 'email', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $customer->update($validated);

        return response()->json([
            'message' => 'Pelanggan berhasil diperbarui.',
            'data' => new CustomerResource($customer->fresh()->loadCount(['orders', 'sales'])),
        ]);
    }

    public function destroy(Customer $customer): JsonResponse
    {
        if ($customer->orders()->exists() || $customer->sales()->exists()) {
            return response()->json([
                'message' => 'Pelanggan memiliki riwayat transaksi dan tidak dapat dihapus.',
            ], 422);
        }

        $customer->delete();

        return response()->json(['message' => 'Pelanggan berhasil dihapus.']);
    }
}
