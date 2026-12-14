import api from "./api";

export {
  rupiah,
  formatDate,
  formatDateTime,
  STATUS_LABELS,
  PAYMENT_LABELS,
  statusColor,
} from "./api";

export const authApi = {
  login: (email, password) => api.post("/auth/login", { email, password }).then((r) => r.data.data),
  me: () => api.get("/auth/me").then((r) => r.data.data),
};

export const customerAuthApi = {
  register: (data) => api.post("/customers/register", data).then((r) => r.data.data),
  login: (identifier, password) => api.post("/customers/login", { identifier, password }).then((r) => r.data.data),
  me: () => api.get("/customers/me").then((r) => r.data.data),
  verifyEmail: (token) => api.get("/customers/verify/email", { params: { token } }).then((r) => r.data.data),
  verifyPhone: (token) => api.get("/customers/verify/phone", { params: { token } }).then((r) => r.data.data),
  resendVerification: (identifier) => api.post("/customers/verify/resend", { identifier }).then((r) => r.data.data),
  updateProfile: (data) => api.patch("/customers/me", data).then((r) => r.data.data),
  changePassword: (currentPassword, newPassword) => api.post("/customers/change-password", { currentPassword, newPassword }).then((r) => r.data.data),
};

export const catalogApi = {
  products: (params) => api.get("/products", { params }).then((r) => r.data.data),
  product: (idOrSlug) => api.get(`/products/${idOrSlug}`).then((r) => r.data.data),
  categories: () => api.get("/categories").then((r) => r.data.data),
  schedules: () => api.get("/schedules/available").then((r) => r.data.data),
  bankAccounts: () => api.get("/payments/bank-accounts").then((r) => r.data.data),
  reviews: (idOrSlug) => api.get(`/products/${idOrSlug}/reviews`).then((r) => r.data.data),
  addReview: (idOrSlug, payload) =>
    api.post(`/products/${idOrSlug}/reviews`, payload).then((r) => r.data.data),
};

export const orderApi = {
  checkout: (payload) => api.post("/orders", payload).then((r) => r.data.data),
  track: (order_code, whatsapp) =>
    api.get("/orders/track", { params: { order_code, whatsapp } }).then((r) => r.data.data),
  myOrders: () => api.get("/orders/my-orders").then((r) => r.data.data),
  uploadPayment: (formData) =>
    api.post("/payments", formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data.data),
};

export const adminApi = {
  dashboard: () => api.get("/admin/dashboard").then((r) => r.data.data),
  salesReport: (days = 7) => api.get("/admin/reports/sales", { params: { days } }).then((r) => r.data.data),
  financeReport: (params) => api.get("/admin/reports/finance", { params }).then((r) => r.data.data),
  orders: (params) => api.get("/admin/orders", { params }).then((r) => r.data.data),
  order: (id) => api.get(`/admin/orders/${id}`).then((r) => r.data.data),
  updateOrderStatus: (id, status, note) =>
    api.patch(`/admin/orders/${id}/status`, { status, note }).then((r) => r.data.data),
  paymentsPending: () => api.get("/payments/pending", { isAdmin: true }).then((r) => r.data.data),
  verifyPayment: (id, status, note) =>
    api.patch(`/payments/${id}/verify`, { status, note }, { isAdmin: true }).then((r) => r.data.data),
  products: (params) => api.get("/admin/products", { params }).then((r) => r.data.data),
  createProduct: (data) => api.post("/admin/products", data).then((r) => r.data.data),
  updateProduct: (id, data) => api.patch(`/admin/products/${id}`, data).then((r) => r.data.data),
  uploadProductImage: (id, formData) =>
    api.post(`/admin/products/${id}/image`, formData).then((r) => r.data.data),
  deleteProduct: (id) => api.delete(`/admin/products/${id}`).then((r) => r.data.data),
  createVariant: (id, data) => api.post(`/admin/products/${id}/variants`, data).then((r) => r.data.data),
  updateVariant: (id, data) => api.patch(`/admin/variants/${id}`, data).then((r) => r.data.data),
  deleteVariant: (id) => api.delete(`/admin/variants/${id}`).then((r) => r.data.data),
  categories: () => api.get("/admin/categories").then((r) => r.data.data),
  createCategory: (data) => api.post("/admin/categories", data).then((r) => r.data.data),
  updateCategory: (id, data) => api.patch(`/admin/categories/${id}`, data).then((r) => r.data.data),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`).then((r) => r.data.data),
  schedules: () => api.get("/schedules", { isAdmin: true }).then((r) => r.data.data),
  createSchedule: (data) => api.post("/schedules", data, { isAdmin: true }).then((r) => r.data.data),
  setScheduleActive: (id, is_active) =>
    api.patch(`/schedules/${id}/active`, { is_active }, { isAdmin: true }).then((r) => r.data.data),
  deleteSchedule: (id) => api.delete(`/schedules/${id}`, { isAdmin: true }).then((r) => r.data.data),
  productionSummary: (date) => api.get("/admin/production/summary", { params: { date } }).then((r) => r.data.data),
  deliveries: () => api.get("/admin/deliveries").then((r) => r.data.data),
  updateDelivery: (id, data) => api.patch(`/admin/deliveries/${id}`, data).then((r) => r.data.data),
  customers: (search) => api.get("/admin/customers", { params: { search } }).then((r) => r.data.data),
  expenses: (params) => api.get("/admin/expenses", { params }).then((r) => r.data.data),
  expenseCategories: () => api.get("/admin/expense-categories").then((r) => r.data.data),
  createExpense: (data) => api.post("/admin/expenses", data).then((r) => r.data.data),
  settings: () => api.get("/admin/settings").then((r) => r.data.data),
  updateSetting: (key, value) => api.put(`/admin/settings/${key}`, { value }).then((r) => r.data.data),
  reviews: () => api.get("/admin/reviews").then((r) => r.data.data),
  deleteReview: (id) => api.delete(`/admin/reviews/${id}`).then((r) => r.data.data),
};