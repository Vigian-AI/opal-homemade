import { query } from "../config/database.js";

export const listBankAccounts = async () => {
  const { rows } = await query(
    "SELECT * FROM bank_accounts WHERE is_active = TRUE ORDER BY id"
  );
  return rows;
};

export const createBankAccount = async ({ bank_name, account_number, account_holder }) => {
  const { rows } = await query(
    `INSERT INTO bank_accounts (bank_name, account_number, account_holder)
     VALUES ($1, $2, $3) RETURNING *`,
    [bank_name, account_number, account_holder]
  );
  return rows[0];
};

export const insertPayment = async (client, p) => {
  const { rows } = await client.query(
    `INSERT INTO payments
     (order_id, bank_account_id, payment_type, amount, proof_image, transfer_reference, transferred_at, verification_status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,'pending') RETURNING *`,
    [p.order_id, p.bank_account_id || null, p.payment_type, p.amount, p.proof_image || null, p.transfer_reference || null, p.transferred_at || new Date()]
  );
  return rows[0];
};

export const findOrderForUpdate = async (client, orderId) => {
  const { rows } = await client.query(
    "SELECT * FROM orders WHERE id = $1 FOR UPDATE",
    [orderId]
  );
  return rows[0] || null;
};

export const findPaymentById = async (id) => {
  const { rows } = await query(
    `SELECT p.*, o.order_code, o.total_amount, o.amount_paid, o.remaining_amount,
       o.payment_status AS order_payment_status, o.order_status,
       c.name AS customer_name, c.whatsapp
     FROM payments p
     JOIN orders o ON o.id = p.order_id
     JOIN customers c ON c.id = o.customer_id
     WHERE p.id = $1`,
    [id]
  );
  return rows[0] || null;
};

export const listPendingPayments = async () => {
  const { rows } = await query(
    `SELECT p.id, p.order_id, p.payment_type, p.amount, p.proof_image, p.created_at,
       o.order_code, o.total_amount, c.name AS customer_name, c.whatsapp
     FROM payments p
     JOIN orders o ON o.id = p.order_id
     JOIN customers c ON c.id = o.customer_id
     WHERE p.verification_status = 'pending'
     ORDER BY p.created_at ASC`
  );
  return rows;
};

export const approvePaymentTx = async (client, { paymentId, adminId, note }) => {
  const { rows: prows } = await client.query(
    `UPDATE payments SET verification_status = 'approved', verified_by = $2,
       verification_note = $3, verified_at = NOW()
     WHERE id = $1 AND verification_status = 'pending' RETURNING *`,
    [paymentId, adminId, note || null]
  );
  const payment = prows[0];
  if (!payment) return null;

  const order = await findOrderForUpdate(client, payment.order_id);
  const amountPaid = Math.round((Number(order.amount_paid) + Number(payment.amount)) * 100) / 100;
  const remaining = Math.max(0, Math.round((Number(order.total_amount) - amountPaid) * 100) / 100);

  let paymentStatus = "unpaid";
  if (amountPaid >= Number(order.total_amount)) paymentStatus = "paid";
  else if (amountPaid > 0) paymentStatus = "partially_paid";

  // DP disetujui -> pesanan dikonfirmasi & masuk antrean produksi.
  // Pelunasan (lunas) -> tetap confirmed, menunggu penyerahan.
  let orderStatus = order.order_status;
  if (["waiting_payment", "waiting_verification"].includes(orderStatus)) {
    orderStatus = "confirmed";
  }

  await client.query(
    `UPDATE orders SET amount_paid = $2, remaining_amount = $3,
       payment_status = $4, order_status = $5, updated_at = NOW()
     WHERE id = $1`,
    [order.id, amountPaid, remaining, paymentStatus, orderStatus]
  );

  await client.query(
    `INSERT INTO order_status_history (order_id, status, description, changed_by)
     VALUES ($1, $2, $3, $4)`,
    [order.id, orderStatus, `Pembayaran ${payment.payment_type} Rp${payment.amount} disetujui`, adminId]
  );

  return { payment, amountPaid, remaining, paymentStatus, orderStatus };
};

export const rejectPaymentTx = async (client, { paymentId, adminId, note }) => {
  const { rows } = await client.query(
    `UPDATE payments SET verification_status = 'rejected', verified_by = $2,
       verification_note = $3, verified_at = NOW()
     WHERE id = $1 AND verification_status = 'pending' RETURNING *`,
    [paymentId, adminId, note || "Bukti pembayaran ditolak"]
  );
  const payment = rows[0];
  if (!payment) return null;

  const order = await findOrderForUpdate(client, payment.order_id);
  // Kembalikan ke menunggu pembayaran agar pelanggan dapat unggah ulang.
  if (["waiting_verification"].includes(order.order_status)) {
    await client.query(
      `UPDATE orders SET order_status = 'waiting_payment', updated_at = NOW() WHERE id = $1`,
      [order.id]
    );
    await client.query(
      `INSERT INTO order_status_history (order_id, status, description, changed_by)
       VALUES ($1, 'waiting_payment', $2, $3)`,
      [order.id, `Pembayaran ditolak: ${note || "-"}`, adminId]
    );
  }
  return payment;
};

// Set status order -> waiting_verification saat pelanggan unggah bukti.
export const markWaitingVerificationTx = async (client, orderId) => {
  await client.query(
    `UPDATE orders SET order_status = 'waiting_verification', updated_at = NOW()
     WHERE id = $1 AND order_status = 'waiting_payment'`,
    [orderId]
  );
};