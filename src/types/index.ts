export type Role = 'admin' | 'kasir' | 'customer';

export interface User {
    id: number;
    name: string;
    email: string;
    role: Role;
    phone: string | null;
    address: string | null;
    avatar: string | null;
    is_active: boolean;
    last_login_at: string | null;
    customer_id?: number | null;
    created_at: string | null;
}

export interface Category {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    color: string | null;
    is_active: boolean;
    products_count?: number;
    created_at: string | null;
}

export interface Supplier {
    id: number;
    name: string;
    contact_person: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    is_active: boolean;
    products_count?: number;
    purchases_count?: number;
    created_at: string | null;
}

export interface Product {
    id: number;
    category_id: number;
    supplier_id: number | null;
    sku: string;
    barcode: string | null;
    name: string;
    slug: string;
    description: string | null;
    image: string | null;
    purchase_price?: number;
    selling_price: number;
    stock: number;
    min_stock: number;
    unit: string;
    is_active: boolean;
    is_low_stock: boolean;
    category?: Category;
    supplier?: Supplier;
    created_at: string | null;
    updated_at?: string | null;
}

export interface Customer {
    id: number;
    user_id: number | null;
    name: string;
    email: string | null;
    phone: string | null;
    address: string | null;
    notes: string | null;
    orders_count?: number;
    sales_count?: number;
    created_at: string | null;
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface Paginated<T> {
    data: T[];
    links: {
        first: string | null;
        last: string | null;
        prev: string | null;
        next: string | null;
    };
    meta: {
        current_page: number;
        from: number | null;
        last_page: number;
        links: PaginationLink[];
        path: string;
        per_page: number;
        to: number | null;
        total: number;
    };
}

export interface SimplePaginationMeta {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from?: number;
    to?: number;
}

export interface CartItem {
    id: number;
    product_id: number;
    quantity: number;
    line_subtotal: number;
    product: Product;
}

export interface Cart {
    id: number;
    user_id: number;
    items: CartItem[];
    created_at: string | null;
}

export interface CartSummary {
    subtotal: number;
    shipping_cost: number;
    discount: number;
    total: number;
    item_count: number;
}

export interface SaleDetail {
    id: number;
    product_id: number | null;
    product_name: string | null;
    sku: string | null;
    quantity: number;
    unit_price: number;
    cost_price: number;
    discount: number;
    subtotal: number;
}

export interface Sale {
    id: number;
    invoice_number: string;
    customer_id: number | null;
    customer?: Customer | null;
    user?: User | null;
    sale_date: string | null;
    subtotal: number;
    discount: number;
    tax: number;
    total: number;
    paid: number;
    change: number;
    payment_method: string;
    status: string;
    notes: string | null;
    details?: SaleDetail[];
    payments?: Payment[];
    details_count?: number;
    created_at: string | null;
}

export interface PurchaseDetail {
    id: number;
    product_id: number | null;
    product_name: string | null;
    sku: string | null;
    quantity: number;
    unit_cost: number;
    subtotal: number;
}

export interface Purchase {
    id: number;
    invoice_number: string;
    supplier_id: number;
    supplier?: Supplier | null;
    user?: User | null;
    purchase_date: string | null;
    subtotal: number;
    discount: number;
    total: number;
    status: string;
    notes: string | null;
    details?: PurchaseDetail[];
    details_count?: number;
    created_at: string | null;
}

export interface Payment {
    id: number;
    method: string;
    amount: number;
    status: string;
    reference: string | null;
    paid_at: string | null;
}

export interface DuitkuPaymentMethod {
    code: string;
    name: string;
    image: string | null;
    fee: number;
}

export interface DuitkuTransaction {
    payment_url: string;
    reference: string;
    va_number: string | null;
}

export interface OrderDetail {
    id: number;
    product_id: number | null;
    product_name: string;
    sku: string | null;
    quantity: number;
    unit_price: number;
    cost_price: number;
    subtotal: number;
}

export interface Order {
    id: number;
    order_number: string;
    user_id: number;
    user?: User | null;
    customer_id: number | null;
    customer?: Customer | null;
    status: string;
    payment_status: string;
    subtotal: number;
    shipping_cost: number;
    discount: number;
    total: number;
    payment_method: string;
    shipping_address: string;
    phone: string;
    notes: string | null;
    placed_at: string | null;
    details?: OrderDetail[];
    payments?: Payment[];
    details_count?: number;
    created_at: string | null;
}

export interface StockMovement {
    id: number;
    product_id: number;
    product?: Product | null;
    user?: User | null;
    type: 'in' | 'out' | 'adjustment' | string;
    quantity: number;
    stock_before: number;
    stock_after: number;
    reference_type: string | null;
    reference_id: number | null;
    notes: string | null;
    created_at: string | null;
}

export interface ProductReturn {
    id: number;
    return_number: string;
    sale_id: number | null;
    sale?: { id: number; invoice_number: string } | null;
    order_id: number | null;
    order?: { id: number; order_number: string } | null;
    customer_id: number | null;
    customer?: Customer | null;
    user?: User | null;
    reason: string;
    total: number;
    status: string;
    return_date: string | null;
    details?: {
        id: number;
        product_id: number | null;
        product_name: string | null;
        sku: string | null;
        quantity: number;
        unit_price: number;
        subtotal: number;
    }[];
    details_count?: number;
    created_at: string | null;
}

export interface StoreSetting {
    id: number;
    store_name: string;
    logo: string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
    tax_percent: number;
    currency: string;
    receipt_footer: string | null;
    low_stock_threshold: number;
}

export interface SalesChartPoint {
    date: string;
    label: string;
    pos: number;
    online: number;
    total: number;
    transactions: number;
}

export interface ProfitChartPoint {
    date: string;
    label: string;
    revenue: number;
    cost: number;
    returns: number;
    profit: number;
}

export interface PurchaseChartPoint {
    date: string;
    label: string;
    total: number;
    transactions: number;
}

export interface DashboardData {
    stats: {
        total_revenue: number;
        today_revenue: number;
        month_revenue: number;
        total_transactions: number;
        total_products: number;
        total_customers: number;
        low_stock_count: number;
        pending_orders: number;
    };
    sales_chart: SalesChartPoint[];
    top_products: {
        id: number;
        name: string;
        sku: string;
        image: string | null;
        quantity: number;
        revenue: number;
    }[];
    recent_transactions: {
        id: number;
        type: 'sale' | 'order';
        number: string;
        customer: string;
        total: number;
        status: string;
        payment_method: string;
        date: string | null;
    }[];
    activities: {
        id: number;
        type: string;
        product: string | null;
        quantity: number;
        stock_after: number;
        user: string;
        notes: string | null;
        created_at: string | null;
    }[];
    low_stock_products: Product[];
    store: StoreSetting;
}

export interface CustomerHomeData {
    stats: {
        total_orders: number;
        active_orders: number;
        total_spent: number;
        cart_items: number;
    };
    recent_orders: Order[];
    featured_products: Product[];
    categories: Category[];
    store: StoreSetting;
}

export interface CheckoutSummary {
    cart: Cart;
    summary: CartSummary;
    customer: {
        name: string;
        phone: string | null;
        address: string | null;
    };
    store: StoreSetting;
    payment_methods: string[];
    shipping_note: string;
}

export interface SalesReport {
    data: {
        id: number;
        number: string;
        channel: 'pos' | 'online';
        date: string | null;
        customer: string;
        cashier: string | null;
        total: number;
        subtotal: number;
        discount: number;
        tax: number;
        status: string;
        payment_method: string;
        payment_status: string;
    }[];
    meta: SimplePaginationMeta;
    summary: {
        total_revenue: number;
        pos_revenue: number;
        online_revenue: number;
        total_transactions: number;
        pos_transactions: number;
        online_transactions: number;
        total_discount: number;
        average_transaction: number;
    };
    chart: SalesChartPoint[];
    range: { from: string; to: string };
}

export interface PurchaseReport {
    data: Purchase[];
    meta: SimplePaginationMeta;
    summary: {
        total_purchases: number;
        total_spend: number;
        total_discount: number;
        average_purchase: number;
    };
    chart: PurchaseChartPoint[];
    range: { from: string; to: string };
}

export interface StockReport {
    data: Product[];
    meta: SimplePaginationMeta;
    summary: {
        total_products: number;
        total_units: number;
        inventory_cost_value: number;
        inventory_sale_value: number;
        low_stock_count: number;
        out_of_stock_count: number;
    };
}

export interface ProfitReport {
    summary: {
        revenue: number;
        pos_revenue: number;
        online_revenue: number;
        cost_of_goods: number;
        returns_total: number;
        gross_profit: number;
        margin_percent: number;
        total_transactions: number;
    };
    chart: ProfitChartPoint[];
    top_products: {
        id: number;
        name: string;
        sku: string;
        quantity: number;
        revenue: number;
        cost: number;
        profit: number;
    }[];
    recent_returns: {
        id: number;
        return_number: string;
        customer: string;
        total: number;
        return_date: string | null;
    }[];
    range: { from: string; to: string };
}

export interface StockOverview {
    data: Product[];
    meta: SimplePaginationMeta;
    summary: {
        total_products: number;
        total_units: number;
        inventory_value: number;
        low_stock_count: number;
        out_of_stock_count: number;
    };
}

export interface NotificationItem {
    id: number;
    title: string;
    message: string;
    time: string;
    type: 'stock' | 'order' | 'payment';
}
