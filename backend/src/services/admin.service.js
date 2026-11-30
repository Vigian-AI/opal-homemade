import { ApiError } from "../middlewares/error.middleware.js";
import { withTransaction } from "../config/database.js";
import { findOrderById } from "../repositories/order.repository.js";
import * as adminRepo from "../repositories/admin.repository.js";
import * as reportRepo from "../repositories/report.repository.js";
import * as productService from "./product.service.js";

const VALID_NEXT = {
  waiting_payment: ["waiting_verification", "cancelled", "expired"],
  waiting_verification: ["confirmed", "cancelled"],
  confirmed: ["in_production", "cancelled"],
  in_production: ["ready", "cancelled"],
  ready: ["shipping", "completed"],
  shipping: ["completed"],
  completed: [],
  cancelled: [],
  expired: [],
};

export const updateOrderStatus = async (id, status, note, adminId) => {
  const order = await findOrderById(id);
  if (!order) throw new ApiError(404, "Pesanan tidak ditemukan");
  const allowed = VALID_NEXT[order.order_status] || [];
  if (!allowed.includes(status)) {
    throw new ApiError(400, `Tidak dapat mengubah status ${order.order_status} -> ${status}`);
  }
  return withTransaction((client) => adminRepo.updateOrderStatusTx(client, id, status, note, adminId));
};

export const listDeliveries = () => adminRepo.listDeliveries();
export const updateDelivery = (id, data) =>
  withTransaction((client) => adminRepo.updateDeliveryTx(client, id, data));

export const listCustomers = (search) => adminRepo.listCustomers(search);

export const listExpenseCategories = () => adminRepo.listExpenseCategories();
export const listExpenses = (filters) => adminRepo.listExpenses(filters);
export const createExpense = (data, adminId) => adminRepo.createExpense(data, adminId);

export const productionSummary = (date) => adminRepo.productionSummary(date);
export const listProductionBatches = () => adminRepo.listProductionBatches();
export const createProductionBatch = (data) => adminRepo.createProductionBatch(data);

// ---------- Dashboard ----------
export const dashboard = async () => {
  const [income, ordersToday, byStatus, byPayment, sales, top, fulfillment, out, activity] =
    await Promise.all([
      reportRepo.totalIncomeToday(),
      reportRepo.totalOrdersToday(),
      reportRepo.countByStatus(),
      reportRepo.countByPaymentStatus(),
      reportRepo.salesByDay(7),
      reportRepo.topProducts(5),
      reportRepo.byFulfillment(),
      reportRepo.outstanding(),
      reportRepo.recentActivity(10),
    ]);
  const statusMap = Object.fromEntries(byStatus.map((r) => [r.order_status, r.total]));
  const paymentMap = Object.fromEntries(byPayment.map((r) => [r.payment_status, r]));
  return {
    total_income_today: income,
    total_orders_today: ordersToday,
    waiting_verification: statusMap.waiting_verification || 0,
    in_production: statusMap.in_production || 0,
    ready: statusMap.ready || 0,
    shipping: statusMap.shipping || 0,
    by_status: statusMap,
    by_payment: paymentMap,
    sales_by_day: sales,
    top_products: top,
    fulfillment,
    outstanding: out,
    recent_activity: activity,
  };
};

export const salesReport = async (days = 7) => ({
  sales_by_day: await reportRepo.salesByDay(days),
  top_products: await reportRepo.topProducts(10),
  fulfillment: await reportRepo.byFulfillment(),
  outstanding: await reportRepo.outstanding(),
});

export const financeReport = async (from, to) => reportRepo.financeSummary(from, to);

// ---------- Settings ----------
export const listSettings = async () => {
  const { listSettings } = await import("../repositories/settings.repository.js");
  return listSettings();
};
export const updateSettings = async (key, value) => adminRepo.setSetting(key, value);

// ---------- Product/category admin (reuse product service) ----------
export const adminProducts = productService;