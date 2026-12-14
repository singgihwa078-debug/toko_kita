<?php

namespace App\Policies;

use App\Models\Order;
use App\Models\User;

class OrderPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isAdmin() || $user->isCustomer();
    }

    public function view(User $user, Order $order): bool
    {
        return $user->isAdmin() || $order->user_id === $user->id;
    }

    public function create(User $user): bool
    {
        return $user->isCustomer();
    }

    public function update(User $user, Order $order): bool
    {
        return $user->isAdmin();
    }

    public function pay(User $user, Order $order): bool
    {
        return $order->user_id === $user->id
            && $order->payment_status !== Order::PAYMENT_PAID
            && $order->status !== Order::STATUS_CANCELLED;
    }

    public function cancel(User $user, Order $order): bool
    {
        if ($user->isAdmin()) {
            return $order->status !== Order::STATUS_COMPLETED;
        }

        return $order->user_id === $user->id
            && $order->status === Order::STATUS_PENDING
            && $order->payment_status !== Order::PAYMENT_PAID;
    }
}
