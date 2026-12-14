<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'shipping_address' => ['required', 'string', 'max:500'],
            'phone' => ['required', 'string', 'max:30'],
            'payment_method' => ['required', Rule::in(['transfer', 'qris', 'card'])],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
