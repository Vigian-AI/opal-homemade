import { supabase, unwrap } from "../config/database.js";

export const listBankAccounts = async () =>
  unwrap(
    await supabase
      .from("bank_accounts")
      .select("*")
      .eq("is_active", true)
      .order("id", { ascending: true })
  );

export const createBankAccount = async ({ bank_name, account_number, account_holder }) =>
  unwrap(
    await supabase
      .from("bank_accounts")
      .insert({ bank_name, account_number, account_holder })
      .select("*")
      .single()
  );

export const submitPaymentRpc = async (p) =>
  unwrap(
    await supabase.rpc("rpc_submit_payment", {
      p_order_id: Number(p.order_id),
      p_bank_account_id: p.bank_account_id ? Number(p.bank_account_id) : null,
      p_payment_type: p.payment_type,
      p_amount: Number(p.amount),
      p_proof_image: p.proof_image || null,
      p_transfer_reference: p.transfer_reference || null,
    })
  );

export const findPaymentById = async (id) => {
  const row = unwrap(
    await supabase
      .from("payments")
      .select(
        `*, orders(order_code, total_amount, amount_paid, remaining_amount,
          payment_status, order_status, customers(name, whatsapp))`
      )
      .eq("id", id)
      .maybeSingle()
  );
  if (!row) return null;

  const { orders, ...rest } = row;
  return {
    ...rest,
    order_code: orders?.order_code ?? null,
    total_amount: orders?.total_amount ?? null,
    amount_paid: orders?.amount_paid ?? null,
    remaining_amount: orders?.remaining_amount ?? null,
    order_payment_status: orders?.payment_status ?? null,
    order_status: orders?.order_status ?? null,
    customer_name: orders?.customers?.name ?? null,
    whatsapp: orders?.customers?.whatsapp ?? null,
  };
};

export const listPendingPayments = async () => {
  const rows = unwrap(
    await supabase
      .from("payments")
      .select(
        `id, order_id, payment_type, amount, proof_image, created_at,
         orders(order_code, total_amount, customers(name, whatsapp))`
      )
      .eq("verification_status", "pending")
      .order("created_at", { ascending: true })
  );

  return rows.map((row) => ({
    id: row.id,
    order_id: row.order_id,
    payment_type: row.payment_type,
    amount: row.amount,
    proof_image: row.proof_image,
    created_at: row.created_at,
    order_code: row.orders?.order_code ?? null,
    total_amount: row.orders?.total_amount ?? null,
    customer_name: row.orders?.customers?.name ?? null,
    whatsapp: row.orders?.customers?.whatsapp ?? null,
  }));
};

export const approvePaymentRpc = async ({ paymentId, adminId, note }) =>
  unwrap(
    await supabase.rpc("rpc_approve_payment", {
      p_payment_id: Number(paymentId),
      p_admin_id: Number(adminId),
      p_note: note || null,
    })
  );

export const rejectPaymentRpc = async ({ paymentId, adminId, note }) =>
  unwrap(
    await supabase.rpc("rpc_reject_payment", {
      p_payment_id: Number(paymentId),
      p_admin_id: Number(adminId),
      p_note: note || null,
    })
  );
