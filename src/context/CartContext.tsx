import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { Cart, CartSummary } from '@/types';

interface CartResponse {
    data: Cart;
    summary: CartSummary;
}

interface CartContextValue {
    cart: Cart | null;
    summary: CartSummary;
    loading: boolean;
    itemCount: number;
    refreshCart: () => Promise<void>;
    addToCart: (productId: number, quantity?: number) => Promise<boolean>;
    updateItem: (itemId: number, quantity: number) => Promise<boolean>;
    removeItem: (itemId: number) => Promise<boolean>;
    clearCart: () => Promise<boolean>;
}

const CartContext = createContext<CartContextValue | null>(null);

const emptySummary: CartSummary = {
    subtotal: 0,
    shipping_cost: 0,
    discount: 0,
    total: 0,
    item_count: 0,
};

export function CartProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const [cart, setCart] = useState<Cart | null>(null);
    const [summary, setSummary] = useState<CartSummary | null>(null);
    const [loading, setLoading] = useState(false);

    const applyResponse = useCallback((response: CartResponse) => {
        setCart(response.data);
        setSummary(response.summary);
    }, []);

    const refreshCart = useCallback(async () => {
        if (user?.role !== 'customer') {
            setCart(null);
            setSummary(null);

            return;
        }

        setLoading(true);

        try {
            const response = await api.get<CartResponse>('/customer/cart');
            applyResponse(response.data);
        } catch {
            setCart(null);
            setSummary(null);
        } finally {
            setLoading(false);
        }
    }, [user?.role, applyResponse]);

    useEffect(() => {
        void refreshCart();
    }, [refreshCart]);

    const addToCart = useCallback(
        async (productId: number, quantity = 1): Promise<boolean> => {
            try {
                const response = await api.post<CartResponse>('/customer/cart/items', {
                    product_id: productId,
                    quantity,
                });
                applyResponse(response.data);

                return true;
            } catch {
                return false;
            }
        },
        [applyResponse],
    );

    const updateItem = useCallback(
        async (itemId: number, quantity: number): Promise<boolean> => {
            try {
                const response = await api.patch<CartResponse>(`/customer/cart/items/${itemId}`, {
                    quantity,
                });
                applyResponse(response.data);

                return true;
            } catch {
                return false;
            }
        },
        [applyResponse],
    );

    const removeItem = useCallback(
        async (itemId: number): Promise<boolean> => {
            try {
                const response = await api.delete<CartResponse>(`/customer/cart/items/${itemId}`);
                applyResponse(response.data);

                return true;
            } catch {
                return false;
            }
        },
        [applyResponse],
    );

    const clearCart = useCallback(async (): Promise<boolean> => {
        try {
            const response = await api.delete<CartResponse>('/customer/cart');
            applyResponse(response.data);

            return true;
        } catch {
            return false;
        }
    }, [applyResponse]);

    const itemCount = summary?.item_count ?? cart?.items?.reduce((total, item) => total + item.quantity, 0) ?? 0;

    const value = useMemo(
        () => ({
            cart,
            summary: summary ?? emptySummary,
            loading,
            itemCount,
            refreshCart,
            addToCart,
            updateItem,
            removeItem,
            clearCart,
        }),
        [cart, summary, loading, itemCount, refreshCart, addToCart, updateItem, removeItem, clearCart],
    );

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
    const context = useContext(CartContext);

    if (!context) {
        throw new Error('useCart harus dipakai di dalam CartProvider.');
    }

    return context;
}
