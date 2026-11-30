import bcrypt from "bcryptjs";
import { pool } from "../src/config/database.js";

const adminSeed = async () => {
  const email = "owner@opal.local";
  const password = "Admin123!";
  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO admins (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'owner')
     ON CONFLICT (email) DO NOTHING`,
    ["Owner Opal", email, hash]
  );
  console.log(`Admin dibuat -> email: ${email} | password: ${password}`);
};

const catalogSeed = async () => {
  const categories = [
    ["Bolu", "Kue bolu lembut berbagai rasa"],
    ["Bolen", "Bolen pisang renyah isi cokelat/keju"],
    ["Premium", "Produk premium Homemade Opal"],
  ];
  const catIds = {};
  for (const [name, desc] of categories) {
    const { rows } = await pool.query(
      `INSERT INTO categories (name, description) VALUES ($1, $2)
       ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
       RETURNING id`,
      [name, desc]
    );
    catIds[name] = rows[0].id;
  }

  const products = [
    { name: "Bolu Pandan", slug: "bolu-pandan", cat: "Bolu", featured: true, desc: "Bolu pandan lembut dengan aroma pandan asli.", variants: [["Kecil", 45000], ["Sedang", 75000], ["Besar", 120000]] },
    { name: "Bolu Cokelat", slug: "bolu-cokelat", cat: "Bolu", featured: true, desc: "Bolu cokelat kaya rasa, cocok untuk semua momen.", variants: [["Kecil", 45000], ["Sedang", 75000], ["Besar", 125000]] },
    { name: "Bolu Keju", slug: "bolu-keju", cat: "Bolu", featured: false, desc: "Bolu keju dengan topping keju melimpah.", variants: [["Kecil", 50000], ["Sedang", 80000], ["Besar", 130000]] },
    { name: "Bolen Pisang Cokelat", slug: "bolen-pisang-cokelat", cat: "Bolen", featured: true, desc: "Bolen pisang renyah isi cokelat premium.", variants: [["Isi 5", 40000], ["Isi 10", 75000]] },
    { name: "Bolen Pisang Keju", slug: "bolen-pisang-keju", cat: "Bolen", featured: false, desc: "Bolen pisang renyah isi keju gurih.", variants: [["Isi 5", 42000], ["Isi 10", 78000]] },
    { name: "Bolu Premium Marble", slug: "bolu-premium-marble", cat: "Premium", featured: true, desc: "Bolu premium dengan motif marble mewah.", variants: [["Sedang", 95000], ["Besar", 150000]] },
  ];

  for (const p of products) {
    const { rows } = await pool.query(
      `INSERT INTO products (category_id, name, slug, description, is_featured, image_url)
       VALUES ($1, $2, $3, $4, $5, NULL)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [catIds[p.cat], p.name, p.slug, p.desc, p.featured]
    );
    const productId = rows[0].id;
    for (const [vname, price] of p.variants) {
      await pool.query(
        `INSERT INTO product_variants (product_id, variant_name, price)
         VALUES ($1, $2, $3)
         ON CONFLICT (product_id, variant_name) DO UPDATE SET price = EXCLUDED.price`,
        [productId, vname, price]
      );
    }
  }
  console.log("Katalog produk & varian di-seed.");
};

const financeSeed = async () => {
  await pool.query(
    `INSERT INTO bank_accounts (bank_name, account_number, account_holder)
     SELECT 'BCA', '1234567890', 'Homemade Opal'
     WHERE NOT EXISTS (SELECT 1 FROM bank_accounts)`
  );
  const cats = ["Bahan Baku", "Operasional", "Kemasan", "Lain-lain"];
  for (const c of cats) {
    await pool.query(
      `INSERT INTO expense_categories (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`,
      [c]
    );
  }
  console.log("Rekening bank & kategori pengeluaran di-seed.");
};

const settingsSeed = async () => {
  await pool.query(
    `INSERT INTO store_settings (setting_key, setting_value, description)
     VALUES
     ('preorder_rules', '{"minimum_days":3,"dp_percentage":50,"payment_expiry_hours":2}'::jsonb, 'Aturan Pre-Order'),
     ('store_information', '{"store_name":"Homemade Opal","timezone":"Asia/Jakarta","whatsapp":"","address":""}'::jsonb, 'Informasi toko'),
     ('operational_settings', '{"allow_pickup":true,"allow_delivery":true,"delivery_fee":15000}'::jsonb, 'Pengaturan operasional')
     ON CONFLICT (setting_key) DO NOTHING`
  );
  console.log("Pengaturan toko di-seed.");
};

const scheduleSeed = async () => {
  const { rows } = await pool.query(`SELECT COUNT(*)::int AS c FROM order_schedules`);
  if (rows[0].c > 0) return;
  const base = new Date();
  base.setDate(base.getDate() + 3);
  const times = [["08:00", "09:00"], ["10:00", "11:00"], ["13:00", "14:00"], ["15:00", "16:00"], ["17:00", "18:00"]];
  for (let d = 0; d < 7; d++) {
    const date = new Date(base);
    date.setDate(base.getDate() + d);
    const dateStr = date.toISOString().split("T")[0];
    for (const [s, e] of times) {
      await pool.query(
        `INSERT INTO order_schedules (schedule_date, start_time, end_time, capacity)
         VALUES ($1, $2, $3, 10) ON CONFLICT DO NOTHING`,
        [dateStr, s, e]
      );
    }
  }
  console.log("Jadwal pre-order 7 hari di-seed.");
};

const run = async () => {
  await adminSeed();
  await catalogSeed();
  await financeSeed();
  await settingsSeed();
  await scheduleSeed();
  console.log("Seed selesai.");
  await pool.end();
};

run().catch((error) => {
  console.error("Seed gagal:", error);
  process.exit(1);
});