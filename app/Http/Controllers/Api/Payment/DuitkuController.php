<?php

namespace App\Http\Controllers\Api\Payment;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Services\DuitkuService;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;

class DuitkuController extends Controller
{
    public function __construct(
        private readonly DuitkuService $duitku,
        private readonly OrderService $orders,
    ) {}

    public function methods(Order $order): JsonResponse
    {
        Gate::authorize('pay', $order);

        return response()->json([
            'data' => $this->duitku->paymentMethods((float) $order->total),
        ]);
    }

    public function create(Request $request, Order $order): JsonResponse
    {
        Gate::authorize('pay', $order);

        $validated = $request->validate([
            'payment_method' => ['required', 'string', 'max:20'],
        ]);

        $transaction = $this->duitku->createTransaction($order, $validated['payment_method']);

        $order->payments()
            ->where('status', Payment::STATUS_PENDING)
            ->update([
                'method' => $validated['payment_method'],
                'reference' => $transaction['reference'],
            ]);

        if (! $order->payments()->where('reference', $transaction['reference'])->exists()) {
            $order->payments()->create([
                'method' => $validated['payment_method'],
                'amount' => $order->total,
                'status' => Payment::STATUS_PENDING,
                'reference' => $transaction['reference'],
            ]);
        }

        $order->update(['payment_method' => $validated['payment_method']]);

        return response()->json([
            'message' => 'Silakan selesaikan pembayaran melalui Duitku.',
            'data' => [
                'payment_url' => $transaction['payment_url'],
                'reference' => $transaction['reference'],
                'va_number' => $transaction['va_number'],
            ],
        ]);
    }

    /**
     * Callback dari Duitku (application/x-www-form-urlencoded).
     */
    public function callback(Request $request): Response
    {
        $payload = $request->all();

        Log::info('Duitku callback received', $payload);

        if (! $this->duitku->verifyCallbackSignature($payload)) {
            Log::warning('Duitku callback signature mismatch', $payload);

            return response('Invalid signature', 403);
        }

        $order = Order::query()
            ->where('order_number', (string) ($payload['merchantOrderId'] ?? ''))
            ->first();

        if (! $order) {
            Log::warning('Duitku callback order not found', $payload);

            return response('Order not found', 404);
        }

        if ((string) ($payload['resultCode'] ?? '') !== '00') {
            Log::info('Duitku callback reported failed payment', $payload);

            $reference = (string) ($payload['reference'] ?? '');

            if ($reference !== '') {
                $order->payments()
                    ->where('status', Payment::STATUS_PENDING)
                    ->where('reference', $reference)
                    ->update(['status' => Payment::STATUS_FAILED]);
            }

            return response('SUCCESS', 200);
        }

        $callbackAmount = (int) round((float) ($payload['amount'] ?? 0));
        $orderAmount = (int) round((float) $order->total);

        if ($callbackAmount !== $orderAmount) {
            Log::warning('Duitku callback amount mismatch', [
                'order_number' => $order->order_number,
                'callback_amount' => $callbackAmount,
                'order_amount' => $orderAmount,
            ]);

            return response('Invalid amount', 400);
        }

        $paymentCode = (string) ($payload['paymentCode'] ?? $payload['paymentMethod'] ?? '');

        $this->orders->markPaidByGateway(
            $order,
            $paymentCode,
            (string) ($payload['reference'] ?? ''),
        );

        return response('SUCCESS', 200);
    }

    /**
     * Return URL setelah pembayaran di halaman Duitku.
     */
    public function return(Request $request): RedirectResponse
    {
        $order = Order::query()
            ->where('order_number', (string) $request->query('merchantOrderId', ''))
            ->first();

        if ($order) {
            return redirect('/shop/orders/'.$order->id.'/status');
        }

        return redirect('/shop/orders');
    }
}
