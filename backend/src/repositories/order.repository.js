import { supabase, unwrap } from "../config/database.js";

const mapOrderRow = (row) => {
  if (!row) return null;
  const { customers, order_schedules, ...rest } = row;
  return {
    ...rest,
    customer_name: customers?.name ?? null,
    whatsapp: customers?.whatsapp ?? null,
    ...(customers?.email !== undefined ? { customer_email: customers.email } : {}),
    schedule_date: order_schedules?.schedule_date ?? null,
    start_time: order_schedules?.start_time ?? null,
    end_time: order_schedules?.end_time ?? null,
  };
};

export const checkoutOrderRpc = async (payload) =>
  unwrap(
    await supabase.rpc("rpc_checkout_order", {
      p_payload: payload,
    })
  );

export const findOrderById = async (id) => {
  const row = unwrap(
    await supabase
      .from("orders")
      .select(
        "*, customers(name, whatsapp, email), order_schedules(schedule_date, start_time, end_time)"
      )
      .eq("id", id)
      .maybeSingle()
  );
  return mapOrderRow(row);
};

export const findOrderWithItems = async (id) => {
  const order = await findOrderById(id);
  if (!order) return null;

  const [items, payments, history, delivery] = await Promise.all([
    supabase.from("order_items").select("*").eq("order_id", id).order("id", { ascending: true }),
    supabase.from("payments").select("*").eq("order_id", id).order("id", { ascending: true }),
    supabase
      .from("order_status_history")
      .select("*")
      .eq("order_id", id)
      .order("created_at", { ascending: true }),
    supabase.from("deliveries").select("*").eq("order_id", id).maybeSingle(),
  ]);

  return {
    ...order,
    items: unwrap(items),
    payments: unwrap(payments),
    history: unwrap(history),
    delivery: unwrap(delivery),
  };
};

export const trackOrder = async (orderCode, whatsapp) => {
  const row = unwrap(
    await supabase
      .from("orders")
      .select(
        `order_code, order_status, payment_status, total_amount,
         amount_paid, remaining_amount, fulfillment_method, created_at,
         customers!inner(whatsapp),
         order_schedules(schedule_date, start_time, end_time),
         order_status_history(status, description, created_at)`
      )
      .eq("order_code", orderCode)
      .eq("customers.whatsapp", whatsapp)
      .maybeSingle()
  );

  if (!row) return null;
  const history = Array.isArray(row.order_status_history)
    ? [...row.order_status_history].sort(
        (a, b) => new Date(a.created_at) - new Date(b.created_at)
      )
    : [];
  return {
    order_code: row.order_code,
    order_status: row.order_status,
    payment_status: row.payment_status,
    total_amount: row.total_amount,
    amount_paid: row.amount_paid,
    remaining_amount: row.remaining_amount,
    fulfillment_method: row.fulfillment_method,
    schedule_date: row.order_schedules?.schedule_date ?? null,
    start_time: row.order_schedules?.start_time ?? null,
    end_time: row.order_schedules?.end_time ?? null,
    created_at: row.created_at,
    history,
  };
};

export const listOrders = async ({
  status,
  payment_status,
  search,
  from,
  to,
  customer_id,
} = {}) => {
  let req = supabase
    .from("orders")
    .select(
      "*, customers(name, whatsapp), order_schedules(schedule_date, start_time, end_time)"
    )
    .order("created_at", { ascending: false });

  if (status) req = req.eq("order_status", status);
  if (payment_status) req = req.eq("payment_status", payment_status);
  if (customer_id) req = req.eq("customer_id", customer_id);
  if (from) req = req.gte("created_at", from);
  if (to) req = req.lte("created_at", to);

  const rows = unwrap(await req).map(mapOrderRow);

  if (search) {
    const q = String(search).toLowerCase();
    return rows.filter(
      (r) =>
        (r.order_code && r.order_code.toLowerCase().includes(q)) ||
        (r.customer_name && r.customer_name.toLowerCase().includes(q))
    );
  }

  return rows;
};

export const updateOrderStatus = async (id, status, description, changedBy) =>
  unwrap(
    await supabase.rpc("rpc_update_order_status", {
      p_order_id: Number(id),
      p_status: status,
      p_description: description || null,
      p_changed_by: changedBy ? Number(changedBy) : null,
    })
  );

export const expireOverdueOrdersRpc = async () =>
  unwrap(await supabase.rpc("rpc_expire_overdue_orders"));
