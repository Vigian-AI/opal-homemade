import { Routes, Route, Navigate } from "react-router-dom";
import PublicLayout from "./components/layout/PublicLayout";
import AdminLayout from "./components/layout/AdminLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import CustomerProtectedRoute from "./components/CustomerProtectedRoute";

import Home from "./pages/public/Home";
import Catalog from "./pages/public/Catalog";
import ProductDetail from "./pages/public/ProductDetail";
import Cart from "./pages/public/Cart";
import Checkout from "./pages/public/Checkout";
import Payment from "./pages/public/Payment";
import CustomerOrders from "./pages/public/Orders";
import AccountSettings from "./pages/public/AccountSettings";
import Login from "./pages/public/Login";

import AdminLogin from "./pages/admin/Login";
import Dashboard from "./pages/admin/Dashboard";
import Orders from "./pages/admin/Orders";
import OrderDetail from "./pages/admin/OrderDetail";
import Payments from "./pages/admin/Payments";
import Products from "./pages/admin/Products";
import Schedules from "./pages/admin/Schedules";
import Production from "./pages/admin/Production";
import Delivery from "./pages/admin/Delivery";
import Customers from "./pages/admin/Customers";
import Reviews from "./pages/admin/Reviews";
import Reports from "./pages/admin/Reports";
import Settings from "./pages/admin/Settings";

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/katalog" element={<Catalog />} />
        <Route path="/produk/:slug" element={<ProductDetail />} />
        <Route path="/keranjang" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/pembayaran/:orderId" element={<Payment />} />
        <Route
          path="/pesanan"
          element={
            <CustomerProtectedRoute>
              <CustomerOrders />
            </CustomerProtectedRoute>
          }
        />
        <Route
          path="/akun"
          element={
            <CustomerProtectedRoute>
              <AccountSettings />
            </CustomerProtectedRoute>
          }
        />
        <Route path="/lacak" element={<Navigate to="/pesanan?tab=lacak" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verifikasi" element={<Navigate to="/login" replace />} />
      </Route>

      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="pesanan" element={<Orders />} />
        <Route path="pesanan/:id" element={<OrderDetail />} />
        <Route path="pembayaran" element={<Payments />} />
        <Route path="produk" element={<Products />} />
        <Route path="jadwal" element={<Schedules />} />
        <Route path="produksi" element={<Production />} />
        <Route path="pengiriman" element={<Delivery />} />
        <Route path="pelanggan" element={<Customers />} />
        <Route path="ulasan" element={<Reviews />} />
        <Route path="laporan" element={<Reports />} />
        <Route path="pengaturan" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}