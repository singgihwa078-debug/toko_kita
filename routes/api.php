<?php

use App\Http\Controllers\Api\Admin\CategoryController;
use App\Http\Controllers\Api\Admin\CustomerController;
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Api\Admin\ProductController;
use App\Http\Controllers\Api\Admin\PurchaseController;
use App\Http\Controllers\Api\Admin\ReportController;
use App\Http\Controllers\Api\Admin\ReturnController;
use App\Http\Controllers\Api\Admin\SaleController;
use App\Http\Controllers\Api\Admin\StockController;
use App\Http\Controllers\Api\Admin\StoreSettingController;
use App\Http\Controllers\Api\Admin\SupplierController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\Customer\CartController;
use App\Http\Controllers\Api\Customer\CatalogController;
use App\Http\Controllers\Api\Customer\CheckoutController;
use App\Http\Controllers\Api\Customer\HomeController;
use App\Http\Controllers\Api\Customer\OrderController as CustomerOrderController;
use App\Http\Controllers\Api\Payment\DuitkuController;
use App\Http\Controllers\Api\StorefrontController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/storefront', [StorefrontController::class, 'index']);
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');

    Route::post('/payments/duitku/callback', [DuitkuController::class, 'callback']);
    Route::get('/payments/duitku/return', [DuitkuController::class, 'return']);

    Route::middleware(['auth:sanctum', 'throttle:api'])->group(function (): void {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::put('/auth/profile', [AuthController::class, 'updateProfile']);
        Route::put('/auth/password', [AuthController::class, 'changePassword']);

        Route::prefix('admin')->middleware('role:admin')->group(function (): void {
            Route::get('/dashboard', [DashboardController::class, 'index']);

            Route::get('/products', [ProductController::class, 'index']);
            Route::post('/products', [ProductController::class, 'store']);
            Route::get('/products/{product}', [ProductController::class, 'show']);
            Route::put('/products/{product}', [ProductController::class, 'update']);
            Route::delete('/products/{product}', [ProductController::class, 'destroy']);
            Route::patch('/products/{product}/toggle', [ProductController::class, 'toggle']);

            Route::apiResource('categories', CategoryController::class)->except(['create', 'edit']);
            Route::apiResource('suppliers', SupplierController::class)->except(['create', 'edit']);
            Route::apiResource('customers', CustomerController::class)->except(['create', 'edit']);

            Route::get('/stock', [StockController::class, 'index']);
            Route::get('/stock/movements', [StockController::class, 'movements']);
            Route::post('/stock/adjust', [StockController::class, 'adjust']);
            Route::post('/stock/in', [StockController::class, 'stockIn']);
            Route::post('/stock/out', [StockController::class, 'stockOut']);

            Route::get('/catalog/active-products', [SaleController::class, 'products']);

            Route::get('/sales', [SaleController::class, 'index']);
            Route::get('/sales/{sale}', [SaleController::class, 'show']);
            Route::post('/sales/{sale}/cancel', [SaleController::class, 'cancel']);

            Route::get('/purchases', [PurchaseController::class, 'index']);
            Route::post('/purchases', [PurchaseController::class, 'store']);
            Route::get('/purchases/{purchase}', [PurchaseController::class, 'show']);

            Route::get('/orders', [AdminOrderController::class, 'index']);
            Route::get('/orders/{order}', [AdminOrderController::class, 'show']);
            Route::patch('/orders/{order}/status', [AdminOrderController::class, 'updateStatus']);
            Route::post('/orders/{order}/cancel', [AdminOrderController::class, 'cancel']);

            Route::apiResource('returns', ReturnController::class)
                ->only(['index', 'store', 'show'])
                ->parameters(['returns' => 'product_return']);

            Route::get('/reports/sales', [ReportController::class, 'sales']);
            Route::get('/reports/purchases', [ReportController::class, 'purchases']);
            Route::get('/reports/stock', [ReportController::class, 'stock']);
            Route::get('/reports/profit', [ReportController::class, 'profit']);

            Route::apiResource('users', UserController::class)->except(['create', 'edit']);
            Route::patch('/users/{user}/toggle', [UserController::class, 'toggle']);

            Route::get('/settings', [StoreSettingController::class, 'show']);
            Route::put('/settings', [StoreSettingController::class, 'update']);
        });

        Route::prefix('cashier')->middleware('role:kasir')->group(function (): void {
            Route::get('/pos/products', [SaleController::class, 'products']);
            Route::get('/customers', [CustomerController::class, 'index']);
            Route::get('/settings', [StoreSettingController::class, 'show']);
            Route::post('/sales', [SaleController::class, 'store']);
        });

        Route::prefix('customer')->middleware('role:customer')->group(function (): void {
            Route::get('/dashboard', [HomeController::class, 'index']);
            Route::get('/catalog/categories', [CatalogController::class, 'categories']);
            Route::get('/catalog', [CatalogController::class, 'index']);
            Route::get('/catalog/{product}', [CatalogController::class, 'show']);

            Route::get('/cart', [CartController::class, 'show']);
            Route::post('/cart/items', [CartController::class, 'add']);
            Route::patch('/cart/items/{cartItem}', [CartController::class, 'update']);
            Route::delete('/cart/items/{cartItem}', [CartController::class, 'remove']);
            Route::delete('/cart', [CartController::class, 'clear']);

            Route::get('/checkout', [CheckoutController::class, 'summary']);
            Route::post('/checkout', [CheckoutController::class, 'store']);

            Route::get('/orders', [CustomerOrderController::class, 'index']);
            Route::get('/orders/{order}', [CustomerOrderController::class, 'show']);
            Route::post('/orders/{order}/pay', [CustomerOrderController::class, 'pay']);
            Route::post('/orders/{order}/cancel', [CustomerOrderController::class, 'cancel']);
            Route::get('/orders/{order}/payment-methods', [DuitkuController::class, 'methods']);
            Route::post('/orders/{order}/duitku', [DuitkuController::class, 'create']);
        });
    });
});
