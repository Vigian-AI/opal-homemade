import { supabase, unwrap } from "../config/database.js";
import { addDays, todayInJakarta } from "../utils/date.util.js";

const toJakartaDate = (isoString) => {
  if (!isoString) return null;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(isoString));
};

const startOfTodayIso = () => `${todayInJakarta()}T00:00:00+07:00`;

export const totalOrdersToday = async () => {
  const { count, error } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .gte("created_at", startOfTodayIso())
    .neq("order_status", "cancelled");

  if (error) unwrap({ data: null, error });
  return count || 0;
};

export const totalIncomeToday = async () => {
  const rows = unwrap(
    await supabase
      .from("payments")
      .select("amount")
      .eq("verification_status", "approved")
      .in("payment_type", ["dp", "settlement"])
      .gte("verified_at", startOfTodayIso())
  );

  return rows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
};

export const countByStatus = async () => {
  const rows = unwrap(await supabase.from("orders").select("order_status"));
  const map = new Map();
  for (const r of rows) {
    map.set(r.order_status, (map.get(r.order_status) || 0) + 1);
  }
  return Array.from(map.entries()).map(([order_status, total]) => ({
    order_status,
    total,
  }));
};

export const countByPaymentStatus = async () => {
  const rows = unwrap(
    await supabase.from("orders").select("payment_status, remaining_amount")
  );
  const map = new Map();
  for (const r of rows) {
    const cur = map.get(r.payment_status) || {
      payment_status: r.payment_status,
      total: 0,
      outstanding: 0,
    };
    cur.total += 1;
    cur.outstanding += Number(r.remaining_amount || 0);
    map.set(r.payment_status, cur);
  }
  return Array.from(map.values());
};

export const salesByDay = async (days = 7) => {
  const count = Math.max(1, Number(days) || 7);
  const today = todayInJakarta();
  const startDate = addDays(today, -(count - 1));

  const totalsByDate = new Map();
  for (let i = 0; i < count; i++) {
    totalsByDate.set(addDays(startDate, i), 0);
  }

  const rows = unwrap(
    await supabase
      .from("payments")
      .select("amount, verified_at")
      .eq("verification_status", "approved")
      .in("payment_type", ["dp", "settlement"])
      .gte("verified_at", `${startDate}T00:00:00+07:00`)
  );

  for (const r of rows) {
    const day = toJakartaDate(r.verified_at);
    if (day && totalsByDate.has(day)) {
      totalsByDate.set(day, totalsByDate.get(day) + Number(r.amount || 0));
    }
  }

  return Array.from(totalsByDate.entries()).map(([date, total]) => ({
    date,
    total,
  }));
};

export const topProducts = async (limit = 10) => {
  const rows = unwrap(
    await supabase
      .from("order_items")
      .select("product_name, quantity, subtotal, orders!inner(payment_status, order_status)")
      .eq("orders.payment_status", "paid")
      .neq("orders.order_status", "cancelled")
  );

  const map = new Map();
  for (const r of rows) {
    const cur = map.get(r.product_name) || {
      product_name: r.product_name,
      total_sold: 0,
      total_sales: 0,
    };
    cur.total_sold += Number(r.quantity || 0);
    cur.total_sales += Number(r.subtotal || 0);
    map.set(r.product_name, cur);
  }

  return Array.from(map.values())
    .sort((a, b) => b.total_sold - a.total_sold)
    .slice(0, Number(limit) || 10);
};

export const byFulfillment = async () => {
  const rows = unwrap(
    await supabase
      .from("orders")
      .select("fulfillment_method")
      .neq("order_status", "cancelled")
  );

  const map = new Map();
  for (const r of rows) {
    map.set(r.fulfillment_method, (map.get(r.fulfillment_method) || 0) + 1);
  }
  return Array.from(map.entries()).map(([fulfillment_method, total]) => ({
    fulfillment_method,
    total,
  }));
};

export const outstanding = async () => {
  const rows = unwrap(
    await supabase
      .from("orders")
      .select("remaining_amount, order_status")
      .in("payment_status", ["unpaid", "partially_paid"])
  );

  const active = rows.filter(
    (r) => r.order_status !== "cancelled" && r.order_status !== "expired"
  );
  return {
    unpaid_orders: active.length,
    outstanding_amount: active.reduce(
      (sum, r) => sum + Number(r.remaining_amount || 0),
      0
    ),
  };
};

export const financeSummary = async (from, to) => {
  let incomeReq = supabase
    .from("payments")
    .select("amount")
    .eq("verification_status", "approved")
    .in("payment_type", ["dp", "settlement"]);

  if (from) {
    const fromIso = /^\d{4}-\d{2}-\d{2}$/.test(from) ? `${from}T00:00:00+07:00` : from;
    incomeReq = incomeReq.gte("verified_at", fromIso);
  }
  if (to) {
    const toIso = /^\d{4}-\d{2}-\d{2}$/.test(to) ? `${to}T23:59:59.999+07:00` : to;
    incomeReq = incomeReq.lte("verified_at", toIso);
  }

  let expenseReq = supabase.from("expenses").select("amount");
  if (from && to) {
    expenseReq = expenseReq.gte("expense_date", from).lte("expense_date", to);
  }

  const [incomeRows, expenseRows] = await Promise.all([
    incomeReq.then(unwrap),
    expenseReq.then(unwrap),
  ]);

  const incomeTotal = incomeRows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const expenseTotal = expenseRows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  return {
    income: incomeTotal,
    expense: expenseTotal,
    profit: incomeTotal - expenseTotal,
  };
};

export const recentActivity = async (limit = 10) => {
  const rows = unwrap(
    await supabase
      .from("order_status_history")
      .select("id, order_id, status, description, created_at, orders(order_code)")
      .order("created_at", { ascending: false })
      .limit(Number(limit) || 10)
  );

  return rows.map(({ orders, ...rest }) => ({
    ...rest,
    order_code: orders?.order_code ?? null,
  }));
};
