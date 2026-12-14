<?php

namespace App\Services;

use App\Models\Order;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class DuitkuService
{
    public function isConfigured(): bool
    {
        return $this->merchantCode() !== '' && $this->apiKey() !== '';
    }

    public function merchantCode(): string
    {
        return (string) config('services.duitku.merchant_code');
    }

    public function apiKey(): string
    {
        return (string) config('services.duitku.api_key');
    }

    public function baseUrl(): string
    {
        return config('services.duitku.sandbox')
            ? 'https://sandbox.duitku.com'
            : 'https://passport.duitku.com';
    }

    /**
     * @return array<int, array{code: string, name: string, image: string|null, fee: float}>
     */
    public function paymentMethods(float $amount): array
    {
        $this->ensureConfigured();

        $datetime = now()->format('Y-m-d H:i:s');
        $amountValue = (int) round($amount);
        $signature = $this->signature($this->merchantCode().$amountValue.$datetime);

        try {
            $response = Http::acceptJson()
                ->asJson()
                ->timeout(20)
                ->post($this->baseUrl().'/webapi/api/merchant/paymentmethod/getpaymentmethod', [
                    'merchantcode' => $this->merchantCode(),
                    'amount' => $amountValue,
                    'datetime' => $datetime,
                    'signature' => $signature,
                ]);
        } catch (ConnectionException $exception) {
            Log::error('Duitku connection failed', ['message' => $exception->getMessage()]);

            throw ValidationException::withMessages([
                'payment' => 'Tidak dapat terhubung ke Duitku. Pastikan server dapat mengakses API Duitku dan IP server terdaftar di dashboard merchant.',
            ]);
        }

        if (! $response->successful()) {
            Log::error('Duitku payment methods request failed', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            throw ValidationException::withMessages([
                'payment' => 'Gagal mengambil metode pembayaran Duitku. Coba lagi beberapa saat.',
            ]);
        }

        $data = $response->json();
        $responseCode = (string) ($data['responseCode'] ?? $data['statusCode'] ?? '');

        if ($responseCode !== '00') {
            throw ValidationException::withMessages([
                'payment' => $data['responseMessage'] ?? $data['statusMessage'] ?? 'Metode pembayaran Duitku tidak tersedia.',
            ]);
        }

        return collect($data['paymentFee'] ?? $data['paymentMethod'] ?? [])
            ->map(fn (array $method): array => [
                'code' => (string) $method['paymentMethod'],
                'name' => (string) $method['paymentName'],
                'image' => isset($method['paymentImage']) ? (string) $method['paymentImage'] : null,
                'fee' => (float) ($method['totalFee'] ?? 0),
            ])
            ->values()
            ->all();
    }

    /**
     * @return array{reference: string, payment_url: string, va_number: string|null}
     */
    public function createTransaction(Order $order, string $paymentMethod): array
    {
        $this->ensureConfigured();

        $order->loadMissing(['details', 'customer', 'user']);

        $amount = (int) round((float) $order->total);
        $merchantOrderId = $order->order_number;
        $signature = $this->signature($this->merchantCode().$merchantOrderId.$amount);

        $customer = $order->customer;
        $name = $customer?->name ?? $order->user?->name ?? 'Pelanggan NexaStore';
        $email = $customer?->email ?? $order->user?->email ?? 'customer@nexastore.test';
        $phone = $order->phone ?? $customer?->phone ?? '080000000000';
        [$firstName, $lastName] = $this->splitName($name);

        $address = [
            'firstName' => $firstName,
            'lastName' => $lastName,
            'address' => $order->shipping_address,
            'city' => 'Jakarta',
            'postalCode' => '12110',
            'phone' => $phone,
            'countryCode' => 'ID',
        ];

        $payload = [
            'merchantCode' => $this->merchantCode(),
            'paymentAmount' => $amount,
            'paymentMethod' => $paymentMethod,
            'merchantOrderId' => $merchantOrderId,
            'productDetails' => Str::limit('Pembayaran pesanan '.$order->order_number.' - NexaStore', 255, ''),
            'additionalParam' => $order->order_number,
            'merchantUserInfo' => $email,
            'customerVaName' => Str::limit($name, 20, ''),
            'email' => $email,
            'phoneNumber' => $phone,
            'customerDetail' => [
                'firstName' => $firstName,
                'lastName' => $lastName,
                'email' => $email,
                'phoneNumber' => $phone,
                'billingAddress' => $address,
                'shippingAddress' => $address,
            ],
            'callbackUrl' => config('services.duitku.callback_url'),
            'returnUrl' => config('services.duitku.return_url'),
            'signature' => $signature,
            'expiryPeriod' => 60,
        ];

        $itemDetails = $this->buildItemDetails($order, $amount);

        if ($itemDetails !== []) {
            $payload['itemDetails'] = $itemDetails;
        }

        try {
            $response = Http::acceptJson()
                ->asJson()
                ->timeout(20)
                ->post($this->baseUrl().'/webapi/api/merchant/v2/inquiry', $payload);
        } catch (ConnectionException $exception) {
            Log::error('Duitku connection failed', ['message' => $exception->getMessage()]);

            throw ValidationException::withMessages([
                'payment' => 'Tidak dapat terhubung ke Duitku. Pastikan server dapat mengakses API Duitku dan IP server terdaftar di dashboard merchant.',
            ]);
        }

        if (! $response->successful()) {
            Log::error('Duitku inquiry failed', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            throw ValidationException::withMessages([
                'payment' => 'Gagal membuat transaksi Duitku. Coba lagi beberapa saat.',
            ]);
        }

        $data = $response->json();

        if (($data['statusCode'] ?? '') !== '00' || empty($data['paymentUrl'])) {
            Log::warning('Duitku inquiry rejected', ['response' => $data]);

            throw ValidationException::withMessages([
                'payment' => $data['statusMessage'] ?? 'Transaksi Duitku ditolak.',
            ]);
        }

        return [
            'reference' => (string) $data['reference'],
            'payment_url' => (string) $data['paymentUrl'],
            'va_number' => isset($data['vaNumber']) ? (string) $data['vaNumber'] : null,
        ];
    }

    /**
     * Callback Duitku memakai signature HMAC-SHA256 dari merchantCode + amount + merchantOrderId.
     *
     * @param  array<string, mixed>  $payload
     */
    public function verifyCallbackSignature(array $payload): bool
    {
        $merchantCode = (string) ($payload['merchantCode'] ?? '');
        $amount = (string) ($payload['amount'] ?? '');
        $merchantOrderId = (string) ($payload['merchantOrderId'] ?? '');
        $signature = (string) ($payload['signature'] ?? '');

        if ($merchantCode === '' || $amount === '' || $merchantOrderId === '' || $signature === '') {
            return false;
        }

        if ($merchantCode !== $this->merchantCode()) {
            return false;
        }

        $expected = $this->signature($merchantCode.$amount.$merchantOrderId);

        return hash_equals($expected, $signature);
    }

    private function signature(string $stringToSign): string
    {
        return hash_hmac('sha256', $stringToSign, $this->apiKey());
    }

    /**
     * Item details hanya dikirim jika totalnya sama dengan paymentAmount,
     * karena Duitku memvalidasi nominal itemDetails terhadap paymentAmount.
     *
     * @return array<int, array{name: string, price: int, quantity: int}>
     */
    private function buildItemDetails(Order $order, int $amount): array
    {
        $items = $order->details
            ->map(fn ($detail): array => [
                'name' => Str::limit((string) $detail->product_name, 255, ''),
                'price' => (int) round((float) $detail->unit_price),
                'quantity' => (int) $detail->quantity,
            ])
            ->values()
            ->all();

        $shipping = (int) round((float) $order->shipping_cost);

        if ($shipping > 0) {
            $items[] = [
                'name' => 'Ongkos Kirim',
                'price' => $shipping,
                'quantity' => 1,
            ];
        }

        $sum = array_sum(array_map(
            fn (array $item): int => $item['price'] * $item['quantity'],
            $items,
        ));

        return $sum === $amount ? $items : [];
    }

    private function ensureConfigured(): void
    {
        if (! $this->isConfigured()) {
            throw ValidationException::withMessages([
                'payment' => 'Duitku belum dikonfigurasi. Lengkapi DUITKU_MERCHANT_CODE dan DUITKU_API_KEY.',
            ]);
        }
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function splitName(string $name): array
    {
        $parts = preg_split('/\s+/', trim($name), 2);

        return [$parts[0] ?? $name, $parts[1] ?? ''];
    }
}
