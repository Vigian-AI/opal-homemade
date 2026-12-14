import { supabase, unwrap } from "../config/database.js";
import { setSetting as upsertSetting } from "./settings.repository.js";

// ---------- Orders ----------
export const updateOrderStatus = async (id, status, description, changedBy) =>
  unwrap(
    await supabase.rpc("rpc_update_order_status", {
      p_order_id: Number(id),
      p_status: status,
      p_description: description || null,
      p_changed_by: changedBy ? Number(changedBy) : null,
    })
  );

// ---------- Delivery ----------
export const listDeliveries = async () => {
  const rows = unwrap(
    await supabase
      .from("deliveries")
      .select(
        `*, orders(order_code, customers(name, whatsapp), order_schedules(schedule_date, start_time, end_time))`
      )
  );

  return rows
    .map(({ orders, ...rest }) => ({
      ...rest,
      order_code: orders?.order_code ?? null,
      customer_name: orders?.customers?.name ?? null,
      whatsapp: orders?.customers?.whatsapp ?? null,
      schedule_date: orders?.order_schedules?.schedule_date ?? null,
      start_time: orders?.order_schedules?.start_time ?? null,
      end_time: orders?.order_schedules?.end_time ?? null,
    }))
    .sort((a, b) => {
      const dateCmp = String(a.schedule_date || "").localeCompare(String(b.schedule_date || ""));
      if (dateCmp !== 0) return dateCmp;
      return String(a.start_time || "").localeCompare(String(b.start_time || ""));
    });
};

export const updateDelivery = async (id, data) => {
  const { delivery_status, courier_name, tracking_number, note } = data;
  const updates = {};
  if (delivery_status !== undefined) updates.delivery_status = delivery_status;
  if (courier_name !== undefined) updates.courier_name = courier_name;
  if (tracking_number !== undefined) updates.tracking_number = tracking_number;
  if (note !== undefined) updates.delivery_note = note;
  if (delivery_status === "delivered") {
    updates.delivered_at = new Date().toISOString();
  }

  return unwrap(
    await supabase
      .from("deliveries")
      .update(updates)
      .eq("id", id)
      .select("*")
      .maybeSingle()
  );
};

// ---------- Customers ----------
export const listCustomers = async (search) => {
  let req = supabase
    .from("customers")
    .select("id, name, whatsapp, email, created_at, orders(id, total_amount, payment_status)");

  if (search) {
    req = req.or(`name.ilike.%${search}%,whatsapp.ilike.%${search}%`);
  }

  const rows = unwrap(await req);

  return rows
    .map(({ orders, ...c }) => {
      const orderList = orders || [];
      const total_orders = orderList.length;
      const total_spent = orderList
        .filter((o) => o.payment_status === "paid")
        .reduce((acc, o) => acc + Number(o.total_amount || 0), 0);
      return {
        ...c,
        total_orders,
        total_spent,
      };
    })
    .sort((a, b) => {
      if (b.total_spent !== a.total_spent) return b.total_spent - a.total_spent;
      return new Date(b.created_at) - new Date(a.created_at);
    });
};

// ---------- Expenses ----------
export const listExpenseCategories = async () =>
  unwrap(
    await supabase
      .from("expense_categories")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true })
  );

export const listExpenses = async ({ from, to } = {}) => {
  let req = supabase
    .from("expenses")
    .select("*, expense_categories(name), admins(name)")
    .order("expense_date", { ascending: false })
    .order("id", { ascending: false });

  if (from && to) {
    req = req.gte("expense_date", from).lte("expense_date", to);
  }

  const rows = unwrap(await req);
  return rows.map(({ expense_categories, admins, ...rest }) => ({
    ...rest,
    category_name: expense_categories?.name ?? null,
    admin_name: admins?.name ?? null,
  }));
};

export const createExpense = async (data, adminId) => {
  const { category_id, description, amount, expense_date, receipt_image } = data;
  const payload = {
    category_id,
    admin_id: adminId,
    description,
    amount,
    receipt_image: receipt_image || null,
  };
  if (expense_date) payload.expense_date = expense_date;

  return unwrap(
    await supabase.from("expenses").insert(payload).select("*").single()
  );
};

// ---------- Production ----------
export const productionSummary = async (scheduleDate) => {
  let req = supabase
    .from("order_items")
    .select(
      `product_name, variant_name, quantity,
       orders!inner(order_status, order_schedules!inner(schedule_date, start_time, end_time))`
    )
    .in("orders.order_status", ["confirmed", "in_production", "ready", "shipping"]);

  if (scheduleDate) {
    req = req.eq("orders.order_schedules.schedule_date", scheduleDate);
  }

  const rows = unwrap(await req);
  const grouped = new Map();

  for (const r of rows) {
    const sched = r.orders?.order_schedules;
    if (!sched) continue;
    const key = `${r.product_name}|${r.variant_name}|${sched.schedule_date}|${sched.start_time}|${sched.end_time}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.total_quantity += Number(r.quantity);
    } else {
      grouped.set(key, {
        product_name: r.product_name,
        variant_name: r.variant_name,
        total_quantity: Number(r.quantity),
        schedule_date: sched.schedule_date,
        start_time: sched.start_time,
        end_time: sched.end_time,
      });
    }
  }

  return Array.from(grouped.values()).sort((a, b) => {
    const dateCmp = String(a.schedule_date).localeCompare(String(b.schedule_date));
    if (dateCmp !== 0) return dateCmp;
    return String(a.start_time).localeCompare(String(b.start_time));
  });
};

export const listProductionBatches = async () => {
  const rows = unwrap(
    await supabase
      .from("production_batches")
      .select("*, order_schedules(schedule_date, start_time, end_time)")
  );

  return rows
    .map(({ order_schedules, ...rest }) => ({
      ...rest,
      schedule_date: order_schedules?.schedule_date ?? null,
      start_time: order_schedules?.start_time ?? null,
      end_time: order_schedules?.end_time ?? null,
    }))
    .sort((a, b) => {
      const dateCmp = String(b.schedule_date || "").localeCompare(String(a.schedule_date || ""));
      if (dateCmp !== 0) return dateCmp;
      return Number(b.id) - Number(a.id);
    });
};

export const createProductionBatch = async (data) => {
  const { schedule_id, batch_name, production_note } = data;
  return unwrap(
    await supabase
      .from("production_batches")
      .insert({
        schedule_id,
        batch_name,
        production_note: production_note || null,
      })
      .select("*")
      .single()
  );
};

// ---------- Settings ----------
export const setSetting = (key, value, description) =>
  upsertSetting(key, value, description);
