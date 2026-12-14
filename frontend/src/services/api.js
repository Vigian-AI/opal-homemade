import axios from "axios";

export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";
export const API_ORIGIN = API_BASE.replace(/\/api\/v1\/?$/, "");

const api = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
});

const isAdminEndpoint = (url = "", method = "get") => {
  const m = String(method).toLowerCase();
  if (url.startsWith("/auth") || url.startsWith("/admin")) return true;
  if (url === "/payments/pending" || /^\/payments\/\d+(\/verify)?$/.test(url)) return true;
  if (url === "/payments/bank-accounts" && m !== "get") return true;
  if (url === "/schedules" || /^\/schedules\/\d+(\/active)?$/.test(url)) return true;
  return false;
};

api.interceptors.request.use((config) => {
  const useAdmin = config.isAdmin === true || isAdminEndpoint(config.url, config.method);
  const tokenKey = useAdmin ? "opal_admin_token" : "opal_customer_token";
  const token = localStorage.getItem(tokenKey);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const message =
      error.response?.data?.message || error.message || "Terjadi kesalahan jaringan";
    return Promise.reject(Object.assign(new Error(message), { status: error.response?.status }));
  }
);

export default api;

export const rupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(Number(value) || 0);

export const formatDate = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
};

export const formatDateTime = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
};

export const STATUS_LABELS = {
  waiting_payment: "Menunggu Pembayaran",
  waiting_verification: "Menunggu Verifikasi",
  confirmed: "Dikonfirmasi",
  in_production: "Dalam Produksi",
  ready: "Siap Diambil/Dikirim",
  shipping: "Dalam Pengiriman",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  expired: "Kedaluwarsa",
};

export const PAYMENT_LABELS = {
  unpaid: "Belum Bayar",
  partially_paid: "Sebagian (DP)",
  paid: "Lunas",
  refunded: "Refund",
};

export const statusColor = (status) => {
  const map = {
    waiting_payment: "bg-amber-100 text-amber-800",
    waiting_verification: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-blue-100 text-blue-800",
    in_production: "bg-purple-100 text-purple-800",
    ready: "bg-indigo-100 text-indigo-800",
    shipping: "bg-cyan-100 text-cyan-800",
    completed: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
    expired: "bg-gray-200 text-gray-700",
  };
  return map[status] || "bg-gray-100 text-gray-700";
};