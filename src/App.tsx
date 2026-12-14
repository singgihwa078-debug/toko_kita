import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Store } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import AdminLayout from '@/layouts/AdminLayout';
import CustomerLayout from '@/layouts/CustomerLayout';
import CashierLayout from '@/layouts/CashierLayout';
import LoginPage from '@/pages/LoginPage';
import NotFoundPage from '@/pages/NotFoundPage';

import DashboardPage from '@/pages/admin/DashboardPage';
import ProductsPage from '@/pages/admin/ProductsPage';
import ProductFormPage from '@/pages/admin/ProductFormPage';
import CategoriesPage from '@/pages/admin/CategoriesPage';
import SuppliersPage from '@/pages/admin/SuppliersPage';
import StockPage from '@/pages/admin/StockPage';
import StockInPage from '@/pages/admin/StockInPage';
import StockOutPage from '@/pages/admin/StockOutPage';
import SalesPage from '@/pages/admin/SalesPage';
import PosPage from '@/pages/cashier/PosPage';
import PurchasesPage from '@/pages/admin/PurchasesPage';
import OrdersPage from '@/pages/admin/OrdersPage';
import CustomersPage from '@/pages/admin/CustomersPage';
import ReturnsPage from '@/pages/admin/ReturnsPage';
import SalesReportPage from '@/pages/admin/reports/SalesReportPage';
import PurchasesReportPage from '@/pages/admin/reports/PurchasesReportPage';
import StockReportPage from '@/pages/admin/reports/StockReportPage';
import ProfitReportPage from '@/pages/admin/reports/ProfitReportPage';
import UsersPage from '@/pages/admin/UsersPage';
import SettingsPage from '@/pages/admin/SettingsPage';
import AdminProfilePage from '@/pages/admin/AdminProfilePage';

import ShopHomePage from '@/pages/customer/ShopHomePage';
import CatalogPage from '@/pages/customer/CatalogPage';
import SearchPage from '@/pages/customer/SearchPage';
import CategoryPage from '@/pages/customer/CategoryPage';
import ProductDetailPage from '@/pages/customer/ProductDetailPage';
import CartPage from '@/pages/customer/CartPage';
import CheckoutPage from '@/pages/customer/CheckoutPage';
import PaymentPage from '@/pages/customer/PaymentPage';
import OrderStatusPage from '@/pages/customer/OrderStatusPage';
import OrderHistoryPage from '@/pages/customer/OrderHistoryPage';
import OrderDetailPage from '@/pages/customer/OrderDetailPage';
import CustomerProfilePage from '@/pages/customer/CustomerProfilePage';

function FullScreenLoader() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cream-50">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-xl shadow-emerald-500/25">
                <Store className="h-7 w-7" />
            </span>
            <p className="text-sm font-semibold text-slate-500">Memuat NexaStore...</p>
        </div>
    );
}

function RoleRoute({ role, children }: { role: 'admin' | 'kasir' | 'customer'; children: React.ReactNode }) {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <FullScreenLoader />;
    }

    if (!user) {
        return <Navigate to="/login" state={{ from: location.pathname }} replace />;
    }

    if (user.role !== role) {
        return <Navigate to={user.role === 'admin' ? '/admin' : user.role === 'kasir' ? '/kasir' : '/shop'} replace />;
    }

    return <>{children}</>;
}

function HomeRedirect() {
    const { user, loading } = useAuth();

    if (loading) {
        return <FullScreenLoader />;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return <Navigate to={user.role === 'admin' ? '/admin' : user.role === 'kasir' ? '/kasir' : '/shop'} replace />;
}

export default function App() {
    return (
        <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route
                path="/admin"
                element={
                    <RoleRoute role="admin">
                        <AdminLayout />
                    </RoleRoute>
                }
            >
                <Route index element={<DashboardPage />} />
                <Route path="products" element={<ProductsPage />} />
                <Route path="products/create" element={<ProductFormPage />} />
                <Route path="products/:productId/edit" element={<ProductFormPage />} />
                <Route path="categories" element={<CategoriesPage />} />
                <Route path="suppliers" element={<SuppliersPage />} />
                <Route path="stock" element={<StockPage />} />
                <Route path="stock/in" element={<StockInPage />} />
                <Route path="stock/out" element={<StockOutPage />} />
                <Route path="sales" element={<SalesPage />} />
                <Route path="purchases" element={<PurchasesPage />} />
                <Route path="orders" element={<OrdersPage />} />
                <Route path="customers" element={<CustomersPage />} />
                <Route path="returns" element={<ReturnsPage />} />
                <Route path="reports/sales" element={<SalesReportPage />} />
                <Route path="reports/purchases" element={<PurchasesReportPage />} />
                <Route path="reports/stock" element={<StockReportPage />} />
                <Route path="reports/profit" element={<ProfitReportPage />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="profile" element={<AdminProfilePage />} />
            </Route>

            <Route
                path="/kasir"
                element={
                    <RoleRoute role="kasir">
                        <CashierLayout />
                    </RoleRoute>
                }
            >
                <Route index element={<PosPage />} />
            </Route>

            <Route
                path="/shop"
                element={
                    <RoleRoute role="customer">
                        <CustomerLayout />
                    </RoleRoute>
                }
            >
                <Route index element={<ShopHomePage />} />
                <Route path="catalog" element={<CatalogPage />} />
                <Route path="search" element={<SearchPage />} />
                <Route path="category/:categoryId" element={<CategoryPage />} />
                <Route path="product/:productId" element={<ProductDetailPage />} />
                <Route path="cart" element={<CartPage />} />
                <Route path="checkout" element={<CheckoutPage />} />
                <Route path="payment/:orderId" element={<PaymentPage />} />
                <Route path="orders" element={<OrderHistoryPage />} />
                <Route path="orders/:orderId" element={<OrderDetailPage />} />
                <Route path="orders/:orderId/status" element={<OrderStatusPage />} />
                <Route path="profile" element={<CustomerProfilePage />} />
            </Route>

            <Route path="/" element={<HomeRedirect />} />
            <Route path="*" element={<NotFoundPage />} />
        </Routes>
    );
}
