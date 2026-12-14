<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\StoreSetting;
use App\Models\Supplier;
use App\Models\User;
use App\Services\InventoryService;
use App\Services\PurchaseService;
use App\Services\ReturnService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            $this->seedStore();
            $admin = $this->seedUsers();
            $this->seedCatalog();
            $this->seedPurchases($admin);
            $this->seedSales($admin);
            $this->seedOrders();
            $this->seedReturns($admin);
        });
    }

    private function seedStore(): void
    {
        StoreSetting::query()->updateOrCreate(['id' => 1], [
            'store_name' => 'NexaStore',
            'logo' => null,
            'address' => 'Jl. Merdeka No. 88, Jakarta Selatan, DKI Jakarta 12110',
            'phone' => '021-555-0199',
            'email' => 'hello@nexastore.id',
            'tax_percent' => 11,
            'currency' => 'IDR',
            'receipt_footer' => 'Terima kasih telah berbelanja di NexaStore. Barang yang sudah dibeli dapat dikembalikan sesuai ketentuan.',
            'low_stock_threshold' => 10,
        ]);
    }

    private function seedUsers(): User
    {
        $admin = User::query()->updateOrCreate(['email' => 'admin@nexastore.test'], [
            'name' => 'Raka Pratama',
            'password' => 'password',
            'role' => User::ROLE_ADMIN,
            'phone' => '0812-3456-7890',
            'address' => 'Jl. Kemang Raya No. 21, Jakarta Selatan',
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        User::query()->updateOrCreate(['email' => 'kasir@nexastore.test'], [
            'name' => 'Dimas Saputra',
            'password' => 'password',
            'role' => User::ROLE_CASHIER,
            'phone' => '0812-0000-1234',
            'address' => null,
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        $customerUser = User::query()->updateOrCreate(['email' => 'customer@nexastore.test'], [
            'name' => 'Alya Putri',
            'password' => 'password',
            'role' => User::ROLE_CUSTOMER,
            'phone' => '0813-8899-2211',
            'address' => 'Jl. Cendana No. 7, Bandung, Jawa Barat',
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        Customer::query()->updateOrCreate(['user_id' => $customerUser->id], [
            'name' => $customerUser->name,
            'email' => $customerUser->email,
            'phone' => $customerUser->phone,
            'address' => $customerUser->address,
            'notes' => 'Pelanggan online terverifikasi.',
        ]);

        $otherUsers = [
            ['name' => 'Rina Maharani', 'email' => 'rina@nexastore.test', 'phone' => '0821-7788-1122', 'address' => 'Jl. Melati No. 18, Surabaya'],
            ['name' => 'Budi Santoso', 'email' => 'budi@nexastore.test', 'phone' => '0857-2211-3344', 'address' => 'Jl. Kenanga No. 5, Yogyakarta'],
            ['name' => 'Maya Lestari', 'email' => 'maya@nexastore.test', 'phone' => '0819-4433-5566', 'address' => 'Jl. Anggrek No. 12, Semarang'],
        ];

        foreach ($otherUsers as $otherUser) {
            $user = User::query()->updateOrCreate(['email' => $otherUser['email']], [
                ...$otherUser,
                'password' => 'password',
                'role' => User::ROLE_CUSTOMER,
                'is_active' => true,
                'email_verified_at' => now(),
            ]);

            Customer::query()->updateOrCreate(['user_id' => $user->id], [
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'address' => $user->address,
            ]);
        }

        $walkInCustomers = [
            ['name' => 'Dewi Anggraini', 'phone' => '0812-1000-2001', 'email' => 'dewi@example.com', 'address' => 'Jl. Pahlawan No. 3, Jakarta'],
            ['name' => 'Fajar Nugroho', 'phone' => '0813-2000-3002', 'email' => 'fajar@example.com', 'address' => 'Jl. Diponegoro No. 10, Bandung'],
            ['name' => 'Siti Rahmawati', 'phone' => '0821-3000-4003', 'email' => 'siti@example.com', 'address' => 'Jl. Ahmad Yani No. 8, Surabaya'],
            ['name' => 'Andi Wijaya', 'phone' => '0857-4000-5004', 'email' => 'andi@example.com', 'address' => 'Jl. Sudirman No. 22, Jakarta'],
            ['name' => 'Nadia Safitri', 'phone' => '0819-5000-6005', 'email' => 'nadia@example.com', 'address' => 'Jl. Gatot Subroto No. 14, Medan'],
        ];

        foreach ($walkInCustomers as $walkIn) {
            Customer::query()->firstOrCreate(['phone' => $walkIn['phone']], [
                ...$walkIn,
                'notes' => 'Pelanggan toko.',
            ]);
        }

        return $admin;
    }

    private function seedCatalog(): void
    {
        $categories = [
            'Elektronik' => ['color' => 'sky', 'description' => 'Perangkat audio, wearable, dan aksesori elektronik harian.'],
            'Fashion Pria' => ['color' => 'slate', 'description' => 'Pakaian pria dengan bahan nyaman untuk aktivitas harian.'],
            'Fashion Wanita' => ['color' => 'rose', 'description' => 'Koleksi busana wanita modern dengan potongan elegan.'],
            'Kecantikan' => ['color' => 'amber', 'description' => 'Perawatan kulit dan makeup dengan bahan pilihan.'],
            'Rumah Tangga' => ['color' => 'teal', 'description' => 'Perlengkapan rumah yang fungsional dan estetis.'],
            'Makanan & Minuman' => ['color' => 'emerald', 'description' => 'Produk konsumsi pilihan untuk stok dapur Anda.'],
        ];

        foreach ($categories as $name => $attributes) {
            Category::query()->updateOrCreate(['name' => $name], [
                'slug' => Str::slug($name),
                'description' => $attributes['description'],
                'color' => $attributes['color'],
                'is_active' => true,
            ]);
        }

        $suppliers = [
            ['name' => 'PT Nusantara Elektronik', 'contact_person' => 'Hendra Gunawan', 'phone' => '021-7001-2211', 'email' => 'sales@nusantara-elektronik.co.id', 'address' => 'Kawasan Industri Pulogadung, Jakarta'],
            ['name' => 'CV Gaya Busana', 'contact_person' => 'Lestari Wulandari', 'phone' => '022-4455-8899', 'email' => 'order@gayabusana.id', 'address' => 'Jl. Cigondewah No. 45, Bandung'],
            ['name' => 'PT Cantika Beauty', 'contact_person' => 'Mega Puspita', 'phone' => '021-8899-3344', 'email' => 'partner@cantikabeauty.co.id', 'address' => 'Jl. Pajajaran No. 19, Bogor'],
            ['name' => 'PT Dapur Sejahtera', 'contact_person' => 'Rudi Hartono', 'phone' => '031-7788-1122', 'email' => 'sales@dapursejahtera.id', 'address' => 'Jl. Rungkut Industri No. 8, Surabaya'],
        ];

        foreach ($suppliers as $supplier) {
            Supplier::query()->updateOrCreate(['name' => $supplier['name']], [
                ...$supplier,
                'is_active' => true,
            ]);
        }

        $categoryMap = Category::query()->pluck('id', 'name');
        $supplierMap = Supplier::query()->pluck('id', 'name');

        $products = [
            ['Elektronik', 'PT Nusantara Elektronik', 'NX-ELC-001', 'Headphone Wireless NexaSound', 'Headphone over-ear dengan noise cancelling dan baterai tahan 30 jam.', 650000, 999000, 120, 10],
            ['Elektronik', 'PT Nusantara Elektronik', 'NX-ELC-002', 'Speaker Bluetooth Mini', 'Speaker portabel tahan air dengan suara stereo yang jernih.', 285000, 449000, 80, 10],
            ['Elektronik', 'PT Nusantara Elektronik', 'NX-ELC-003', 'Smartwatch Fit Pro', 'Jam pintar dengan pemantau detak jantung dan GPS.', 720000, 1199000, 4, 8],
            ['Elektronik', 'PT Nusantara Elektronik', 'NX-ELC-004', 'Power Bank 20000mAh', 'Pengisi daya cepat 22.5W dengan dua port USB.', 210000, 329000, 60, 10],
            ['Elektronik', 'PT Nusantara Elektronik', 'NX-ELC-005', 'Keyboard Mechanical RGB', 'Keyboard mekanikal 87 tombol dengan switch tactile.', 420000, 649000, 35, 8],
            ['Elektronik', 'PT Nusantara Elektronik', 'NX-ELC-006', 'Mouse Wireless Ergonomic', 'Mouse nirkabel senyap dengan desain ergonomis.', 125000, 199000, 3, 8],
            ['Fashion Pria', 'CV Gaya Busana', 'NX-FPR-001', 'Kemeja Linen Premium', 'Kemeja linen lengan panjang dengan potongan relaxed fit.', 165000, 279000, 90, 10],
            ['Fashion Pria', 'CV Gaya Busana', 'NX-FPR-002', 'Kaos Katun Combed', 'Kaos katun combed 30s dengan jahitan rapi.', 65000, 119000, 140, 15],
            ['Fashion Pria', 'CV Gaya Busana', 'NX-FPR-003', 'Jaket Bomber Urban', 'Jaket bomber ringan dengan lapisan tahan angin.', 245000, 399000, 7, 10],
            ['Fashion Pria', 'CV Gaya Busana', 'NX-FPR-004', 'Celana Chino Slim', 'Celana chino stretch dengan warna netral.', 180000, 299000, 45, 10],
            ['Fashion Wanita', 'CV Gaya Busana', 'NX-FWN-001', 'Dress Midi Floral', 'Dress midi dengan motif floral dan bahan flowy.', 215000, 359000, 65, 10],
            ['Fashion Wanita', 'CV Gaya Busana', 'NX-FWN-002', 'Blouse Satin', 'Blouse satin dengan detail kancing tersembunyi.', 145000, 249000, 30, 8],
            ['Fashion Wanita', 'CV Gaya Busana', 'NX-FWN-003', 'Tote Bag Kanvas', 'Tas tote kanvas tebal dengan kantong internal.', 95000, 169000, 2, 8],
            ['Fashion Wanita', 'CV Gaya Busana', 'NX-FWN-004', 'Hijab Voal Premium', 'Hijab voal premium dengan tekstur lembut.', 55000, 99000, 110, 15],
            ['Kecantikan', 'PT Cantika Beauty', 'NX-BTY-001', 'Serum Vitamin C', 'Serum pencerah dengan 10% vitamin C dan niacinamide.', 78000, 149000, 75, 10],
            ['Kecantikan', 'PT Cantika Beauty', 'NX-BTY-002', 'Lipstik Matte Velvet', 'Lipstik matte tahan lama dengan finish velvet.', 45000, 89000, 5, 10],
            ['Kecantikan', 'PT Cantika Beauty', 'NX-BTY-003', 'Sunscreen SPF50', 'Sunscreen ringan dengan perlindungan broad spectrum.', 68000, 129000, 85, 10],
            ['Kecantikan', 'PT Cantika Beauty', 'NX-BTY-004', 'Face Wash Gentle', 'Pembersih wajah lembut untuk kulit sensitif.', 42000, 79000, 50, 10],
            ['Rumah Tangga', 'PT Dapur Sejahtera', 'NX-HME-001', 'Diffuser Aroma', 'Diffuser ultrasonik dengan lampu ambient.', 160000, 259000, 40, 8],
            ['Rumah Tangga', 'PT Dapur Sejahtera', 'NX-HME-002', 'Set Pisau Dapur', 'Set enam pisau stainless dengan blok penyimpanan.', 230000, 379000, 25, 6],
            ['Rumah Tangga', 'PT Dapur Sejahtera', 'NX-HME-003', 'Lampu Meja Minimalis', 'Lampu meja LED dengan tiga tingkat kecerahan.', 120000, 199000, 18, 6],
            ['Rumah Tangga', 'PT Dapur Sejahtera', 'NX-HME-004', 'Tempat Sampah Sensor', 'Tempat sampah 12 liter dengan sensor gerak.', 275000, 439000, 6, 6],
            ['Makanan & Minuman', 'PT Dapur Sejahtera', 'NX-FNB-001', 'Kopi Arabika 250g', 'Biji kopi arabika single origin Gayo, medium roast.', 68000, 115000, 95, 15],
            ['Makanan & Minuman', 'PT Dapur Sejahtera', 'NX-FNB-002', 'Matcha Premium', 'Matcha ceremonial grade dari Uji, Jepang.', 92000, 159000, 55, 10],
            ['Makanan & Minuman', 'PT Dapur Sejahtera', 'NX-FNB-003', 'Madu Hutan 500ml', 'Madu hutan murni tanpa tambahan gula.', 85000, 145000, 70, 10],
            ['Makanan & Minuman', 'PT Dapur Sejahtera', 'NX-FNB-004', 'Granola Mix 500g', 'Granola panggang dengan kacang dan buah kering.', 72000, 125000, 33, 10],
        ];

        $inventory = app(InventoryService::class);

        foreach ($products as [$category, $supplier, $sku, $name, $description, $purchasePrice, $sellingPrice, $stock, $minStock]) {
            $product = Product::query()->updateOrCreate(['sku' => $sku], [
                'category_id' => $categoryMap[$category],
                'supplier_id' => $supplierMap[$supplier],
                'name' => $name,
                'slug' => Str::slug($name).'-'.Str::lower(Str::random(4)),
                'description' => $description,
                'image' => null,
                'purchase_price' => $purchasePrice,
                'selling_price' => $sellingPrice,
                'stock' => 0,
                'min_stock' => $minStock,
                'unit' => 'pcs',
                'is_active' => true,
            ]);

            $inventory->increase($product, $stock, StockMovement::TYPE_IN, null, null, 'Stok awal produk');
        }
    }

    private function seedPurchases(User $admin): void
    {
        $purchaseService = app(PurchaseService::class);
        $products = Product::query()->whereIn('sku', [
            'NX-ELC-001',
            'NX-ELC-002',
            'NX-FPR-002',
            'NX-FWN-004',
            'NX-FNB-001',
        ])->get()->keyBy('sku');

        $purchases = [
            ['days_ago' => 25, 'supplier' => 'PT Nusantara Elektronik', 'items' => [['NX-ELC-001', 24, 640000], ['NX-ELC-002', 30, 280000]]],
            ['days_ago' => 18, 'supplier' => 'CV Gaya Busana', 'items' => [['NX-FPR-002', 60, 62000], ['NX-FWN-004', 80, 53000]]],
            ['days_ago' => 11, 'supplier' => 'PT Dapur Sejahtera', 'items' => [['NX-FNB-001', 50, 66000]]],
            ['days_ago' => 4, 'supplier' => 'PT Nusantara Elektronik', 'items' => [['NX-ELC-001', 12, 645000]]],
        ];

        foreach ($purchases as $purchase) {
            $supplier = Supplier::query()->where('name', $purchase['supplier'])->firstOrFail();
            $items = collect($purchase['items'])->map(fn (array $item): array => [
                'product_id' => $products[$item[0]]->id,
                'quantity' => $item[1],
                'unit_cost' => $item[2],
            ])->all();

            $created = $purchaseService->create([
                'supplier_id' => $supplier->id,
                'purchase_date' => now()->subDays($purchase['days_ago'])->toDateString(),
                'items' => $items,
                'discount' => 0,
                'notes' => 'Pembelian stok rutin.',
            ], $admin);

            DB::table('stock_movements')
                ->where('reference_type', $created->getMorphClass())
                ->where('reference_id', $created->id)
                ->update([
                    'created_at' => now()->subDays($purchase['days_ago']),
                    'updated_at' => now()->subDays($purchase['days_ago']),
                ]);
        }
    }

    private function seedSales(User $admin): void
    {
        $inventory = app(InventoryService::class);
        $customers = Customer::query()->get();
        $products = Product::query()->where('stock', '>', 3)->get();
        $methods = ['cash', 'transfer', 'qris', 'card'];

        for ($index = 0; $index < 24; $index++) {
            $saleDate = now()->subDays(random_int(0, 29))->setTime(random_int(8, 20), random_int(0, 59));
            $selected = $products->random(random_int(1, 3));
            $subtotal = 0.0;
            $items = [];

            foreach ($selected as $product) {
                $quantity = random_int(1, min(3, max(1, $product->stock - 1)));
                $lineSubtotal = (float) $product->selling_price * $quantity;
                $subtotal += $lineSubtotal;
                $items[] = ['product' => $product, 'quantity' => $quantity, 'subtotal' => $lineSubtotal];
            }

            $discount = $index % 5 === 0 ? 10000.0 : 0.0;
            $tax = round(($subtotal - $discount) * 0.11, 2);
            $total = round($subtotal - $discount + $tax, 2);
            $paid = ceil($total / 10000) * 10000;
            $method = $methods[array_rand($methods)];

            $sale = Sale::query()->create([
                'invoice_number' => 'INV-SEED-'.str_pad((string) ($index + 1), 4, '0', STR_PAD_LEFT),
                'customer_id' => $customers->random()->id,
                'user_id' => $admin->id,
                'sale_date' => $saleDate,
                'subtotal' => $subtotal,
                'discount' => $discount,
                'tax' => $tax,
                'total' => $total,
                'paid' => $paid,
                'change' => $paid - $total,
                'payment_method' => $method,
                'status' => Sale::STATUS_COMPLETED,
                'notes' => null,
            ]);

            foreach ($items as $item) {
                $sale->details()->create([
                    'product_id' => $item['product']->id,
                    'quantity' => $item['quantity'],
                    'unit_price' => (float) $item['product']->selling_price,
                    'cost_price' => (float) $item['product']->purchase_price,
                    'discount' => 0,
                    'subtotal' => $item['subtotal'],
                ]);

                $movement = $inventory->decrease(
                    $item['product'],
                    $item['quantity'],
                    StockMovement::TYPE_OUT,
                    $sale,
                    $admin,
                    'Penjualan '.$sale->invoice_number,
                );

                DB::table('stock_movements')->where('id', $movement->id)->update([
                    'created_at' => $saleDate,
                    'updated_at' => $saleDate,
                ]);
            }

            $sale->payments()->create([
                'method' => $method,
                'amount' => $total,
                'status' => Payment::STATUS_PAID,
                'reference' => 'PAY-SEED-'.str_pad((string) ($index + 1), 4, '0', STR_PAD_LEFT),
                'paid_at' => $saleDate,
            ]);
        }
    }

    private function seedOrders(): void
    {
        $inventory = app(InventoryService::class);
        $customerUser = User::query()->where('email', 'customer@nexastore.test')->firstOrFail();
        $customer = $customerUser->customer;
        $products = Product::query()->where('stock', '>', 5)->get();

        $orderStates = [
            ['status' => Order::STATUS_COMPLETED, 'payment' => Order::PAYMENT_PAID, 'days' => 21],
            ['status' => Order::STATUS_COMPLETED, 'payment' => Order::PAYMENT_PAID, 'days' => 16],
            ['status' => Order::STATUS_SHIPPED, 'payment' => Order::PAYMENT_PAID, 'days' => 9],
            ['status' => Order::STATUS_PROCESSING, 'payment' => Order::PAYMENT_PAID, 'days' => 5],
            ['status' => Order::STATUS_PENDING, 'payment' => Order::PAYMENT_UNPAID, 'days' => 2],
            ['status' => Order::STATUS_PENDING, 'payment' => Order::PAYMENT_UNPAID, 'days' => 1],
        ];

        foreach ($orderStates as $index => $state) {
            $placedAt = now()->subDays($state['days'])->setTime(random_int(9, 19), random_int(0, 59));
            $selected = $products->random(random_int(1, 3));
            $subtotal = 0.0;
            $items = [];

            foreach ($selected as $product) {
                $quantity = random_int(1, min(2, max(1, $product->stock - 2)));
                $lineSubtotal = (float) $product->selling_price * $quantity;
                $subtotal += $lineSubtotal;
                $items[] = ['product' => $product, 'quantity' => $quantity, 'subtotal' => $lineSubtotal];
            }

            $shipping = $subtotal >= 500000 ? 0.0 : 15000.0;
            $total = $subtotal + $shipping;

            $order = Order::query()->create([
                'order_number' => 'ORD-SEED-'.str_pad((string) ($index + 1), 4, '0', STR_PAD_LEFT),
                'user_id' => $customerUser->id,
                'customer_id' => $customer->id,
                'status' => $state['status'],
                'payment_status' => $state['payment'],
                'subtotal' => $subtotal,
                'shipping_cost' => $shipping,
                'discount' => 0,
                'total' => $total,
                'payment_method' => $state['payment'] === Order::PAYMENT_PAID ? 'transfer' : null,
                'shipping_address' => $customer->address,
                'phone' => $customer->phone,
                'notes' => $state['payment'] === Order::PAYMENT_UNPAID ? 'Menunggu pembayaran.' : null,
                'placed_at' => $placedAt,
            ]);

            foreach ($items as $item) {
                $order->details()->create([
                    'product_id' => $item['product']->id,
                    'product_name' => $item['product']->name,
                    'sku' => $item['product']->sku,
                    'quantity' => $item['quantity'],
                    'unit_price' => (float) $item['product']->selling_price,
                    'cost_price' => (float) $item['product']->purchase_price,
                    'subtotal' => $item['subtotal'],
                ]);

                $movement = $inventory->decrease(
                    $item['product'],
                    $item['quantity'],
                    StockMovement::TYPE_OUT,
                    $order,
                    $customerUser,
                    'Pesanan online '.$order->order_number,
                );

                DB::table('stock_movements')->where('id', $movement->id)->update([
                    'created_at' => $placedAt,
                    'updated_at' => $placedAt,
                ]);
            }

            if ($state['payment'] === Order::PAYMENT_PAID) {
                $order->payments()->create([
                    'method' => 'transfer',
                    'amount' => $total,
                    'status' => Payment::STATUS_PAID,
                    'reference' => 'PAY-ORD-'.str_pad((string) ($index + 1), 4, '0', STR_PAD_LEFT),
                    'paid_at' => $placedAt,
                ]);
            }
        }
    }

    private function seedReturns(User $admin): void
    {
        $returnService = app(ReturnService::class);
        $sale = Sale::query()->where('status', Sale::STATUS_COMPLETED)->with('details')->latest('sale_date')->first();
        $order = Order::query()->where('payment_status', Order::PAYMENT_PAID)->with('details')->latest('placed_at')->first();

        if ($sale) {
            $detail = $sale->details->first();
            $returnService->create([
                'sale_id' => $sale->id,
                'reason' => 'Produk tidak sesuai deskripsi.',
                'items' => [['product_id' => $detail->product_id, 'quantity' => 1]],
            ], $admin);
        }

        if ($order) {
            $detail = $order->details->first();
            $returnService->create([
                'order_id' => $order->id,
                'reason' => 'Kemasan rusak saat diterima.',
                'items' => [['product_id' => $detail->product_id, 'quantity' => 1]],
            ], $admin);
        }
    }
}
