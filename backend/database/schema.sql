-- ============================================================
-- Homemade Opal Bolu & Bolen - Skema Database PostgreSQL (3NF)
-- 18 tabel utama + enum + index + constraint
-- ============================================================

BEGIN;

DROP TABLE IF EXISTS admin_activity_logs CASCADE;
DROP TABLE IF EXISTS product_reviews CASCADE;
DROP TABLE IF EXISTS store_settings CASCADE;
DROP TABLE IF EXISTS expenses CASCADE;
DROP TABLE IF EXISTS expense_categories CASCADE;
DROP TABLE IF EXISTS production_items CASCADE;
DROP TABLE IF EXISTS production_batches CASCADE;
DROP TABLE IF EXISTS deliveries CASCADE;
DROP TABLE IF EXISTS order_status_history CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS bank_accounts CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS order_schedules CASCADE;
DROP TABLE IF EXISTS product_variants CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS admins CASCADE;

DROP TYPE IF EXISTS admin_role CASCADE;
DROP TYPE IF EXISTS fulfillment_method CASCADE;
DROP TYPE IF EXISTS order_status CASCADE;
DROP TYPE IF EXISTS payment_status CASCADE;
DROP TYPE IF EXISTS payment_type CASCADE;
DROP TYPE IF EXISTS verification_status CASCADE;
DROP TYPE IF EXISTS delivery_status CASCADE;
DROP TYPE IF EXISTS production_status CASCADE;

-- ============================================================
-- ENUM
-- ============================================================
CREATE TYPE admin_role AS ENUM ('owner', 'admin', 'cashier', 'production', 'delivery');
CREATE TYPE fulfillment_method AS ENUM ('pickup', 'delivery');
CREATE TYPE order_status AS ENUM (
  'waiting_payment', 'waiting_verification', 'confirmed', 'in_production',
  'ready', 'shipping', 'completed', 'cancelled', 'expired'
);
CREATE TYPE payment_status AS ENUM ('unpaid', 'partially_paid', 'paid', 'refunded');
CREATE TYPE payment_type AS ENUM ('dp', 'settlement', 'refund');
CREATE TYPE verification_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE delivery_status AS ENUM ('waiting', 'assigned', 'shipping', 'delivered', 'failed');
CREATE TYPE production_status AS ENUM ('pending', 'in_progress', 'completed');

-- ============================================================
-- PENGGUNA & ADMIN
-- ============================================================
CREATE TABLE admins (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role admin_role NOT NULL DEFAULT 'admin',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE customers (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  whatsapp VARCHAR(20) NOT NULL,
  email VARCHAR(150) UNIQUE,
  password_hash TEXT,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_token VARCHAR(100),
  verification_expires TIMESTAMPTZ,
  auth_provider VARCHAR(20) DEFAULT 'local',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_customers_whatsapp ON customers(whatsapp);
CREATE INDEX idx_customers_verification_token ON customers(verification_token);

-- ============================================================
-- KATALOG PRODUK
-- ============================================================
CREATE TABLE categories (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id BIGINT REFERENCES categories(id) ON DELETE RESTRICT,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(180) NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_active ON products(is_active);

CREATE TABLE product_variants (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  variant_name VARCHAR(100) NOT NULL,
  price NUMERIC(14,2) NOT NULL CHECK (price >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(product_id, variant_name)
);
CREATE INDEX idx_variants_product ON product_variants(product_id);

-- ============================================================
-- JADWAL PRE-ORDER
-- ============================================================
CREATE TABLE order_schedules (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  schedule_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  reserved_orders INTEGER NOT NULL DEFAULT 0 CHECK (reserved_orders >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_schedule_time CHECK (end_time > start_time),
  CONSTRAINT chk_schedule_capacity CHECK (reserved_orders <= capacity),
  UNIQUE(schedule_date, start_time, end_time)
);
CREATE INDEX idx_order_schedules_date ON order_schedules(schedule_date);

-- ============================================================
-- TRANSAKSI PRE-ORDER
-- ============================================================
CREATE TABLE orders (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_code VARCHAR(40) NOT NULL UNIQUE,
  customer_id BIGINT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  schedule_id BIGINT NOT NULL REFERENCES order_schedules(id) ON DELETE RESTRICT,
  fulfillment_method fulfillment_method NOT NULL,
  subtotal NUMERIC(14,2) NOT NULL CHECK (subtotal >= 0),
  delivery_fee NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  total_amount NUMERIC(14,2) NOT NULL CHECK (total_amount >= 0),
  dp_percentage NUMERIC(5,2) NOT NULL DEFAULT 50 CHECK (dp_percentage > 0 AND dp_percentage <= 100),
  dp_required NUMERIC(14,2) NOT NULL CHECK (dp_required >= 0),
  amount_paid NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  remaining_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (remaining_amount >= 0),
  payment_status payment_status NOT NULL DEFAULT 'unpaid',
  order_status order_status NOT NULL DEFAULT 'waiting_payment',
  customer_note TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_order_total CHECK (total_amount = subtotal + delivery_fee),
  CONSTRAINT chk_order_payment CHECK (amount_paid + remaining_amount = total_amount)
);
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_schedule ON orders(schedule_id);
CREATE INDEX idx_orders_status ON orders(order_status);
CREATE INDEX idx_orders_created ON orders(created_at);
CREATE INDEX idx_orders_code ON orders(order_code);

CREATE TABLE order_items (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  variant_id BIGINT REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name VARCHAR(150) NOT NULL,
  variant_name VARCHAR(100) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(14,2) NOT NULL CHECK (unit_price >= 0),
  subtotal NUMERIC(14,2) NOT NULL CHECK (subtotal >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_order_items_order ON order_items(order_id);

-- ============================================================
-- PEMBAYARAN
-- ============================================================
CREATE TABLE bank_accounts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bank_name VARCHAR(100) NOT NULL,
  account_number VARCHAR(50) NOT NULL,
  account_holder VARCHAR(100) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payments (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  bank_account_id BIGINT REFERENCES bank_accounts(id) ON DELETE SET NULL,
  payment_type payment_type NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  proof_image TEXT,
  transfer_reference VARCHAR(100),
  transferred_at TIMESTAMPTZ,
  verification_status verification_status NOT NULL DEFAULT 'pending',
  verified_by BIGINT REFERENCES admins(id) ON DELETE SET NULL,
  verification_note TEXT,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_payments_order ON payments(order_id);
CREATE INDEX idx_payments_verification ON payments(verification_status);

-- ============================================================
-- OPERASIONAL TOKO
-- ============================================================
CREATE TABLE deliveries (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id BIGINT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE RESTRICT,
  recipient_name VARCHAR(100) NOT NULL,
  recipient_phone VARCHAR(20) NOT NULL,
  address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  postal_code VARCHAR(10),
  delivery_fee NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  courier_name VARCHAR(100),
  tracking_number VARCHAR(100),
  delivery_status delivery_status NOT NULL DEFAULT 'waiting',
  delivered_at TIMESTAMPTZ,
  delivery_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_status_history (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  status order_status NOT NULL,
  description TEXT,
  changed_by BIGINT REFERENCES admins(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_order_history ON order_status_history(order_id, created_at);

CREATE TABLE production_batches (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  schedule_id BIGINT NOT NULL REFERENCES order_schedules(id) ON DELETE RESTRICT,
  batch_name VARCHAR(150) NOT NULL,
  status production_status NOT NULL DEFAULT 'pending',
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  production_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE production_items (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  batch_id BIGINT NOT NULL REFERENCES production_batches(id) ON DELETE RESTRICT,
  variant_id BIGINT REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name VARCHAR(150) NOT NULL,
  variant_name VARCHAR(100) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  completed_quantity INTEGER NOT NULL DEFAULT 0 CHECK (completed_quantity >= 0),
  status production_status NOT NULL DEFAULT 'pending',
  CONSTRAINT chk_production_quantity CHECK (completed_quantity <= quantity)
);

-- ============================================================
-- KEUANGAN
-- ============================================================
CREATE TABLE expense_categories (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE expenses (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id BIGINT NOT NULL REFERENCES expense_categories(id) ON DELETE RESTRICT,
  admin_id BIGINT REFERENCES admins(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  receipt_image TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_expenses_date ON expenses(expense_date);

-- ============================================================
-- PENGATURAN & AKTIVITAS ADMIN
-- ============================================================
CREATE TABLE store_settings (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE admin_activity_logs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  admin_id BIGINT REFERENCES admins(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(100),
  entity_id BIGINT,
  old_values JSONB,
  new_values JSONB,
  ip_address INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_admin_logs_date ON admin_activity_logs(created_at);

-- ============================================================
-- ULASAN PRODUK (verified purchase)
-- ============================================================
CREATE TABLE product_reviews (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  customer_id BIGINT REFERENCES customers(id) ON DELETE SET NULL,
  variant_id BIGINT REFERENCES product_variants(id) ON DELETE SET NULL,
  author_name VARCHAR(100) NOT NULL,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(order_id, product_id)
);
CREATE INDEX idx_reviews_product ON product_reviews(product_id);

-- ============================================================
-- SUPABASE ATOMIC RPC FUNCTIONS (Transaksi & Row-Level Locking)
-- ============================================================

-- 1. Checkout Pre-Order atomik (lock slot jadwal + validasi varian + insert order/items/delivery/history)
CREATE OR REPLACE FUNCTION rpc_checkout_order(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer_id BIGINT := (p_payload->>'customer_id')::BIGINT;
  v_schedule_id BIGINT := (p_payload->>'schedule_id')::BIGINT;
  v_fulfillment fulfillment_method := (p_payload->>'fulfillment_method')::fulfillment_method;
  v_customer_note TEXT := NULLIF(p_payload->>'customer_note', '');
  v_order_code VARCHAR(40) := p_payload->>'order_code';
  v_delivery_fee NUMERIC(14,2) := COALESCE((p_payload->>'delivery_fee')::NUMERIC, 0);
  v_dp_percentage NUMERIC(5,2) := COALESCE((p_payload->>'dp_percentage')::NUMERIC, 50);
  v_expiry_hours NUMERIC := COALESCE((p_payload->>'expiry_hours')::NUMERIC, 2);
  v_minimum_date DATE := (p_payload->>'minimum_date')::DATE;
  v_minimum_days INTEGER := COALESCE((p_payload->>'minimum_days')::INTEGER, 3);
  v_delivery JSONB := p_payload->'delivery';

  v_schedule order_schedules%ROWTYPE;
  v_customer RECORD;
  v_item JSONB;
  v_variant RECORD;
  v_variant_id BIGINT;
  v_quantity INTEGER;
  v_line_subtotal NUMERIC(14,2);
  v_subtotal NUMERIC(14,2) := 0;
  v_total_amount NUMERIC(14,2);
  v_dp_required NUMERIC(14,2);
  v_expires_at TIMESTAMPTZ;
  v_resolved_items JSONB := '[]'::JSONB;
  v_order orders%ROWTYPE;
BEGIN
  -- 1. Kunci baris jadwal untuk mencegah pemesanan ganda
  SELECT * INTO v_schedule
  FROM order_schedules
  WHERE id = v_schedule_id
  FOR UPDATE;

  IF NOT FOUND OR NOT v_schedule.is_active THEN
    RAISE EXCEPTION '400:Jadwal tidak tersedia';
  END IF;

  IF v_schedule.reserved_orders >= v_schedule.capacity THEN
    RAISE EXCEPTION '409:Jadwal pada slot tersebut sudah penuh';
  END IF;

  -- 2. Validasi H-N di database
  IF v_minimum_date IS NOT NULL AND v_schedule.schedule_date < v_minimum_date THEN
    RAISE EXCEPTION '400:Tanggal penerimaan minimal H-% dari hari ini (paling awal %)', v_minimum_days, v_minimum_date;
  END IF;

  -- 3. Verifikasi customer
  SELECT id, name, whatsapp, email INTO v_customer
  FROM customers
  WHERE id = v_customer_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION '404:Customer tidak ditemukan';
  END IF;

  -- 4. Validasi produk & hitung subtotal dari harga DB
  IF p_payload->'items' IS NULL OR jsonb_array_length(p_payload->'items') = 0 THEN
    RAISE EXCEPTION '400:Keranjang kosong, minimal 1 produk';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'items') LOOP
    v_variant_id := (v_item->>'variant_id')::BIGINT;
    v_quantity := (v_item->>'quantity')::INTEGER;

    IF v_quantity IS NULL OR v_quantity < 1 THEN
      RAISE EXCEPTION '400:Jumlah produk minimal 1';
    END IF;

    SELECT v.id AS variant_id, v.variant_name, v.price, v.is_active,
           p.id AS product_id, p.name AS product_name, p.is_active AS product_active
    INTO v_variant
    FROM product_variants v
    JOIN products p ON p.id = v.product_id
    WHERE v.id = v_variant_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION '400:Varian produk tidak ditemukan: %', v_variant_id;
    END IF;

    IF NOT v_variant.is_active OR NOT v_variant.product_active THEN
      RAISE EXCEPTION '400:Produk/varian tidak aktif: %', v_variant.product_name;
    END IF;

    v_line_subtotal := ROUND(v_variant.price * v_quantity, 2);
    v_subtotal := ROUND(v_subtotal + v_line_subtotal, 2);

    v_resolved_items := v_resolved_items || jsonb_build_object(
      'variant_id', v_variant.variant_id,
      'product_name', v_variant.product_name,
      'variant_name', v_variant.variant_name,
      'quantity', v_quantity,
      'unit_price', v_variant.price,
      'subtotal', v_line_subtotal
    );
  END LOOP;

  IF v_fulfillment <> 'delivery' THEN
    v_delivery_fee := 0;
  END IF;

  v_total_amount := ROUND(v_subtotal + v_delivery_fee, 2);
  v_dp_required := ROUND((v_total_amount * v_dp_percentage) / 100.0, 2);
  v_expires_at := NOW() + make_interval(secs => GREATEST(1, ROUND(v_expiry_hours * 3600)::INTEGER));

  -- 5. Simpan order
  INSERT INTO orders (
    order_code, customer_id, schedule_id, fulfillment_method, subtotal, delivery_fee,
    total_amount, dp_percentage, dp_required, amount_paid, remaining_amount,
    payment_status, order_status, customer_note, expires_at
  )
  VALUES (
    v_order_code, v_customer.id, v_schedule.id, v_fulfillment, v_subtotal, v_delivery_fee,
    v_total_amount, v_dp_percentage, v_dp_required, 0, v_total_amount,
    'unpaid', 'waiting_payment', v_customer_note, v_expires_at
  )
  RETURNING * INTO v_order;

  -- 6. Simpan order_items
  FOR v_item IN SELECT * FROM jsonb_array_elements(v_resolved_items) LOOP
    INSERT INTO order_items (
      order_id, variant_id, product_name, variant_name, quantity, unit_price, subtotal
    )
    VALUES (
      v_order.id,
      (v_item->>'variant_id')::BIGINT,
      v_item->>'product_name',
      v_item->>'variant_name',
      (v_item->>'quantity')::INTEGER,
      (v_item->>'unit_price')::NUMERIC(14,2),
      (v_item->>'subtotal')::NUMERIC(14,2)
    );
  END LOOP;

  -- 7. Simpan delivery bila diperlukan
  IF v_fulfillment = 'delivery' THEN
    INSERT INTO deliveries (
      order_id, recipient_name, recipient_phone, address, city, postal_code, delivery_fee
    )
    VALUES (
      v_order.id,
      v_delivery->>'recipient_name',
      COALESCE(NULLIF(v_delivery->>'recipient_phone', ''), v_customer.whatsapp),
      v_delivery->>'address',
      COALESCE(NULLIF(v_delivery->>'city', ''), '-'),
      NULLIF(v_delivery->>'postal_code', ''),
      v_delivery_fee
    );
  END IF;

  -- 8. Pesan kapasitas jadwal
  UPDATE order_schedules
  SET reserved_orders = reserved_orders + 1
  WHERE id = v_schedule.id AND is_active = TRUE AND reserved_orders < capacity;

  -- 9. Riwayat status awal
  INSERT INTO order_status_history (order_id, status, description)
  VALUES (
    v_order.id,
    'waiting_payment',
    FORMAT('Pesanan dibuat. DP wajib Rp%s (%s%%)', v_dp_required, v_dp_percentage)
  );

  RETURN jsonb_build_object(
    'id', v_order.id,
    'order_code', v_order.order_code,
    'total_amount', v_order.total_amount,
    'dp_required', v_order.dp_required,
    'dp_percentage', v_order.dp_percentage,
    'remaining_amount', v_order.remaining_amount,
    'payment_status', v_order.payment_status,
    'order_status', v_order.order_status,
    'expires_at', v_order.expires_at,
    'schedule', jsonb_build_object(
      'date', v_schedule.schedule_date,
      'start_time', v_schedule.start_time,
      'end_time', v_schedule.end_time
    ),
    'fulfillment_method', v_order.fulfillment_method
  );
END;
$$;

-- 2. Submit bukti pembayaran atomik
CREATE OR REPLACE FUNCTION rpc_submit_payment(
  p_order_id BIGINT,
  p_bank_account_id BIGINT,
  p_payment_type payment_type,
  p_amount NUMERIC,
  p_proof_image TEXT,
  p_transfer_reference TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payment payments%ROWTYPE;
BEGIN
  INSERT INTO payments (
    order_id, bank_account_id, payment_type, amount,
    proof_image, transfer_reference, transferred_at, verification_status
  )
  VALUES (
    p_order_id, p_bank_account_id, p_payment_type, p_amount,
    p_proof_image, p_transfer_reference, NOW(), 'pending'
  )
  RETURNING * INTO v_payment;

  UPDATE orders
  SET order_status = 'waiting_verification', updated_at = NOW()
  WHERE id = p_order_id AND order_status = 'waiting_payment';

  RETURN to_jsonb(v_payment);
END;
$$;

-- 3. Approve pembayaran atomik (lock order + hitung sisa + update status + history)
CREATE OR REPLACE FUNCTION rpc_approve_payment(
  p_payment_id BIGINT,
  p_admin_id BIGINT,
  p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payment payments%ROWTYPE;
  v_order orders%ROWTYPE;
  v_amount_paid NUMERIC(14,2);
  v_remaining NUMERIC(14,2);
  v_payment_status payment_status;
  v_order_status order_status;
BEGIN
  UPDATE payments
  SET verification_status = 'approved',
      verified_by = p_admin_id,
      verification_note = p_note,
      verified_at = NOW()
  WHERE id = p_payment_id AND verification_status = 'pending'
  RETURNING * INTO v_payment;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_order FROM orders WHERE id = v_payment.order_id FOR UPDATE;

  v_amount_paid := ROUND(v_order.amount_paid + v_payment.amount, 2);
  v_remaining := GREATEST(0, ROUND(v_order.total_amount - v_amount_paid, 2));

  IF v_amount_paid >= v_order.total_amount THEN
    v_payment_status := 'paid';
  ELSIF v_amount_paid > 0 THEN
    v_payment_status := 'partially_paid';
  ELSE
    v_payment_status := 'unpaid';
  END IF;

  v_order_status := v_order.order_status;
  IF v_order_status IN ('waiting_payment', 'waiting_verification') THEN
    v_order_status := 'confirmed';
  END IF;

  UPDATE orders
  SET amount_paid = v_amount_paid,
      remaining_amount = v_remaining,
      payment_status = v_payment_status,
      order_status = v_order_status,
      updated_at = NOW()
  WHERE id = v_order.id;

  INSERT INTO order_status_history (order_id, status, description, changed_by)
  VALUES (
    v_order.id,
    v_order_status,
    FORMAT('Pembayaran %s Rp%s disetujui', v_payment.payment_type, v_payment.amount),
    p_admin_id
  );

  RETURN jsonb_build_object(
    'payment', to_jsonb(v_payment),
    'amountPaid', v_amount_paid,
    'remaining', v_remaining,
    'paymentStatus', v_payment_status,
    'orderStatus', v_order_status
  );
END;
$$;

-- 4. Reject pembayaran atomik
CREATE OR REPLACE FUNCTION rpc_reject_payment(
  p_payment_id BIGINT,
  p_admin_id BIGINT,
  p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payment payments%ROWTYPE;
  v_order orders%ROWTYPE;
BEGIN
  UPDATE payments
  SET verification_status = 'rejected',
      verified_by = p_admin_id,
      verification_note = COALESCE(NULLIF(p_note, ''), 'Bukti pembayaran ditolak'),
      verified_at = NOW()
  WHERE id = p_payment_id AND verification_status = 'pending'
  RETURNING * INTO v_payment;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_order FROM orders WHERE id = v_payment.order_id FOR UPDATE;

  IF v_order.order_status = 'waiting_verification' THEN
    UPDATE orders
    SET order_status = 'waiting_payment', updated_at = NOW()
    WHERE id = v_order.id;

    INSERT INTO order_status_history (order_id, status, description, changed_by)
    VALUES (
      v_order.id,
      'waiting_payment',
      FORMAT('Pembayaran ditolak: %s', COALESCE(NULLIF(p_note, ''), '-')),
      p_admin_id
    );
  END IF;

  RETURN to_jsonb(v_payment);
END;
$$;

-- 5. Update status order + catat riwayat atomik
CREATE OR REPLACE FUNCTION rpc_update_order_status(
  p_order_id BIGINT,
  p_status order_status,
  p_description TEXT DEFAULT NULL,
  p_changed_by BIGINT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order orders%ROWTYPE;
BEGIN
  UPDATE orders
  SET order_status = p_status, updated_at = NOW()
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  INSERT INTO order_status_history (order_id, status, description, changed_by)
  VALUES (p_order_id, p_status, p_description, p_changed_by);

  RETURN to_jsonb(v_order);
END;
$$;

-- 6. Tandai pesanan kedaluwarsa & lepaskan kapasitas jadwal atomik
CREATE OR REPLACE FUNCTION rpc_expire_overdue_orders()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row RECORD;
  v_count INTEGER := 0;
BEGIN
  FOR v_row IN
    SELECT id, schedule_id
    FROM orders
    WHERE order_status = 'waiting_payment'
      AND expires_at IS NOT NULL
      AND expires_at < NOW()
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE orders
    SET order_status = 'expired', updated_at = NOW()
    WHERE id = v_row.id AND order_status = 'waiting_payment';

    IF FOUND THEN
      UPDATE order_schedules
      SET reserved_orders = GREATEST(reserved_orders - 1, 0)
      WHERE id = v_row.schedule_id;

      INSERT INTO order_status_history (order_id, status, description)
      VALUES (
        v_row.id,
        'expired',
        'Pesanan kedaluwarsa karena pembayaran tidak diterima'
      );

      v_count := v_count + 1;
    END IF;
  END LOOP;

  RETURN v_count;
END;
$$;

-- Pastikan PostgREST Supabase langsung mengenali skema & RPC terbaru
NOTIFY pgrst, 'reload schema';

COMMIT;