<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\ProductResource;
use App\Http\Resources\StoreSettingResource;
use App\Models\Category;
use App\Models\Product;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;

class StorefrontController extends Controller
{
    public function index(): JsonResponse
    {
        $products = Product::query()
            ->active()
            ->where('stock', '>', 0)
            ->with('category')
            ->orderByDesc('created_at')
            ->limit(8)
            ->get();

        $categories = Category::query()
            ->where('is_active', true)
            ->withCount(['products' => fn ($query) => $query->where('is_active', true)])
            ->orderBy('name')
            ->get();

        return response()->json([
            'store' => new StoreSettingResource(StoreSetting::current()),
            'categories' => CategoryResource::collection($categories),
            'featured_products' => ProductResource::collection($products),
        ]);
    }
}
