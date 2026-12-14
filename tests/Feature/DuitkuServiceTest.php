<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Services\DuitkuService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DuitkuServiceTest extends TestCase
{
    use RefreshDatabase;

    private const string MERCHANT_CODE = 'DS38205';

    private const string API_KEY = 'test-api-key';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.duitku.merchant_code' => self::MERCHANT_CODE,
            'services.duitku.api_key' => self::API_KEY,
            'services.duitku.sandbox' => true,
            'services.duitku.callback_url' => 'https://example.test/callback',
            'services.duitku.return_url' => 'https://example.test/return',
        ]);
    }

    public function test_payment_methods_uses_hmac_signature_and_parses_payment_fee(): void
    {
        Http::fake([
            'sandbox.duitku.com/*' => Http::response([
                'paymentFee' => [
                    [
                        'paymentMethod' => 'BR',
                        'paymentName' => 'BCA VA',
                        'paymentImage' => 'https://example.test/bca.png',
                        'totalFee' => '0',
                    ],
                    [
                        'paymentMethod' => 'OV',
                        'paymentName' => 'OVO',
                        'paymentImage' => null,
                        'totalFee' => '2500',
                    ],
                ],
                'responseCode' => '00',
                'responseMessage' => 'SUCCESS',
            ]),
        ]);

        $methods = app(DuitkuService::class)->paymentMethods(518000);

        $this->assertCount(2, $methods);
        $this->assertSame('BR', $methods[0]['code']);
        $this->assertSame('BCA VA', $methods[0]['name']);
        $this->assertSame(0.0, $methods[0]['fee']);
        $this->assertSame(2500.0, $methods[1]['fee']);

        Http::assertSent(function (ClientRequest $request): bool {
            $data = $request->data();
            $expected = hash_hmac(
                'sha256',
                self::MERCHANT_CODE.$data['amount'].$data['datetime'],
                self::API_KEY,
            );

            return $request->url() === 'https://sandbox.duitku.com/webapi/api/merchant/paymentmethod/getpaymentmethod'
                && $data['merchantcode'] === self::MERCHANT_CODE
                && $data['signature'] === $expected;
        });
    }

    public function test_create_transaction_sends_required_payload_and_hmac_signature(): void
    {
        $order = Order::factory()->create([
            'status' => Order::STATUS_PENDING,
            'payment_status' => Order::PAYMENT_UNPAID,
            'subtotal' => 500000,
            'shipping_cost' => 18000,
            'discount' => 0,
            'total' => 518000,
        ]);

        $order->details()->create([
            'product_name' => 'Sepatu Lari Nexa',
            'sku' => 'NXA-SHOE-01',
            'quantity' => 2,
            'unit_price' => 250000,
            'cost_price' => 180000,
            'subtotal' => 500000,
        ]);

        Http::fake([
            'sandbox.duitku.com/*' => Http::response([
                'merchantCode' => self::MERCHANT_CODE,
                'reference' => 'DXXXX-REF-001',
                'paymentUrl' => 'https://sandbox.duitku.com/topup/test',
                'vaNumber' => '7007014001444348',
                'amount' => '518000',
                'statusCode' => '00',
                'statusMessage' => 'SUCCESS',
            ]),
        ]);

        $transaction = app(DuitkuService::class)->createTransaction($order->fresh(), 'BR');

        $this->assertSame('DXXXX-REF-001', $transaction['reference']);
        $this->assertSame('https://sandbox.duitku.com/topup/test', $transaction['payment_url']);
        $this->assertSame('7007014001444348', $transaction['va_number']);

        Http::assertSent(function (ClientRequest $request) use ($order): bool {
            $data = $request->data();
            $expected = hash_hmac(
                'sha256',
                self::MERCHANT_CODE.$order->order_number.'518000',
                self::API_KEY,
            );
            $itemTotal = array_sum(array_map(
                fn (array $item): int => $item['price'] * $item['quantity'],
                $data['itemDetails'],
            ));

            return $request->url() === 'https://sandbox.duitku.com/webapi/api/merchant/v2/inquiry'
                && $data['paymentAmount'] === 518000
                && $data['productDetails'] !== ''
                && $data['signature'] === $expected
                && $itemTotal === $data['paymentAmount'];
        });
    }

    public function test_callback_signature_verification_uses_hmac_sha256(): void
    {
        $service = app(DuitkuService::class);
        $payload = [
            'merchantCode' => self::MERCHANT_CODE,
            'amount' => '518000',
            'merchantOrderId' => 'ORD-TEST-001',
        ];

        $valid = $payload + [
            'signature' => hash_hmac(
                'sha256',
                self::MERCHANT_CODE.'518000'.'ORD-TEST-001',
                self::API_KEY,
            ),
        ];

        $this->assertTrue($service->verifyCallbackSignature($valid));
        $this->assertFalse($service->verifyCallbackSignature(['signature' => 'deadbeef'] + $payload));
        $this->assertFalse($service->verifyCallbackSignature(
            ['merchantCode' => 'OTHER'] + $valid,
        ));
    }

    public function test_callback_marks_order_paid_once_and_rejects_wrong_amount(): void
    {
        $order = Order::factory()->create([
            'status' => Order::STATUS_PENDING,
            'payment_status' => Order::PAYMENT_UNPAID,
            'subtotal' => 518000,
            'shipping_cost' => 0,
            'discount' => 0,
            'total' => 518000,
        ]);

        $payload = [
            'merchantCode' => self::MERCHANT_CODE,
            'amount' => '518000',
            'merchantOrderId' => $order->order_number,
            'productDetail' => 'Pembayaran pesanan '.$order->order_number,
            'additionalParam' => '',
            'paymentCode' => 'BR',
            'resultCode' => '00',
            'merchantUserId' => (string) $order->user_id,
            'reference' => 'DUITKU-REF-001',
        ];
        $payload['signature'] = hash_hmac(
            'sha256',
            self::MERCHANT_CODE.'518000'.$order->order_number,
            self::API_KEY,
        );

        $this->post('/api/v1/payments/duitku/callback', $payload)
            ->assertOk()
            ->assertSee('SUCCESS');

        $order->refresh();

        $this->assertSame(Order::PAYMENT_PAID, $order->payment_status);
        $this->assertSame(Order::STATUS_PROCESSING, $order->status);
        $this->assertSame('BR', $order->payment_method);
        $this->assertSame(1, $order->payments()->count());

        $this->post('/api/v1/payments/duitku/callback', $payload)
            ->assertOk()
            ->assertSee('SUCCESS');

        $this->assertSame(1, $order->payments()->count());

        $secondOrder = Order::factory()->create([
            'status' => Order::STATUS_PENDING,
            'payment_status' => Order::PAYMENT_UNPAID,
            'subtotal' => 100000,
            'shipping_cost' => 0,
            'discount' => 0,
            'total' => 100000,
        ]);
        $wrongAmount = [
            'merchantCode' => self::MERCHANT_CODE,
            'amount' => '999',
            'merchantOrderId' => $secondOrder->order_number,
            'paymentCode' => 'BR',
            'resultCode' => '00',
            'reference' => 'DUITKU-REF-002',
        ];
        $wrongAmount['signature'] = hash_hmac(
            'sha256',
            self::MERCHANT_CODE.'999'.$secondOrder->order_number,
            self::API_KEY,
        );

        $this->post('/api/v1/payments/duitku/callback', $wrongAmount)
            ->assertStatus(400)
            ->assertSee('Invalid amount');

        $this->assertSame(Order::PAYMENT_UNPAID, $secondOrder->fresh()->payment_status);
        $this->assertSame(0, Payment::query()->where('payable_id', $secondOrder->id)->count());
    }

    public function test_manual_payment_endpoint_is_disabled(): void
    {
        $user = User::factory()->customer()->create();
        $order = Order::factory()->create([
            'user_id' => $user->id,
            'status' => Order::STATUS_PENDING,
            'payment_status' => Order::PAYMENT_UNPAID,
        ]);

        Sanctum::actingAs($user);

        $this->postJson("/api/v1/customer/orders/{$order->id}/pay", ['method' => 'transfer'])
            ->assertStatus(422)
            ->assertJsonPath(
                'message',
                'Pembayaran manual tidak tersedia. Silakan gunakan halaman pembayaran Duitku.',
            );

        $this->assertSame(Order::PAYMENT_UNPAID, $order->fresh()->payment_status);
        $this->assertSame(0, $order->payments()->count());
    }

    public function test_failed_callback_marks_pending_payment_failed(): void
    {
        $order = Order::factory()->create([
            'status' => Order::STATUS_PENDING,
            'payment_status' => Order::PAYMENT_UNPAID,
            'subtotal' => 100000,
            'shipping_cost' => 0,
            'discount' => 0,
            'total' => 100000,
        ]);

        $payment = $order->payments()->create([
            'method' => 'BR',
            'amount' => 100000,
            'status' => Payment::STATUS_PENDING,
            'reference' => 'DUITKU-REF-FAIL',
        ]);

        $payload = [
            'merchantCode' => self::MERCHANT_CODE,
            'amount' => '100000',
            'merchantOrderId' => $order->order_number,
            'paymentCode' => 'BR',
            'resultCode' => '01',
            'reference' => 'DUITKU-REF-FAIL',
        ];
        $payload['signature'] = hash_hmac(
            'sha256',
            self::MERCHANT_CODE.'100000'.$order->order_number,
            self::API_KEY,
        );

        $this->post('/api/v1/payments/duitku/callback', $payload)
            ->assertOk()
            ->assertSee('SUCCESS');

        $this->assertSame(Payment::STATUS_FAILED, $payment->fresh()->status);
        $this->assertSame(Order::PAYMENT_UNPAID, $order->fresh()->payment_status);
    }
}
