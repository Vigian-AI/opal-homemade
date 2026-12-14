import bcrypt from "bcryptjs";
import { supabase, unwrap } from "../src/config/database.js";

const adminSeed = async () => {
  const email = "owner@opal.local";
  const password = "Admin123!";
  const hash = await bcrypt.hash(password, 10);

  unwrap(
    await supabase
      .from("admins")
      .upsert(
        { name: "Owner Opal", email, password_hash: hash, role: "owner" },
        { onConflict: "email", ignoreDuplicates: true }
      )
  );
  console.log(`Admin dibuat -> email: ${email} | password: ${password}`);
};

const catalogSeed = async () => {
  const categories = [
    { name: "Bolu", description: "Kue bolu lembut berbagai rasa" },
    { name: "Bolen", description: "Bolen pisang renyah isi cokelat/keju" },
    { name: "Premium", description: "Produk premium Homemade Opal" },
  ];

  const catIds = {};
  for (const cat of categories) {
    const row = unwrap(
      await supabase
        .from("categories")
        .upsert(cat, { onConflict: "name" })
        .select("id")
        .single()
    );
    catIds[cat.name] = row.id;
  }

  const products = [
    {
      name: "Bolu Pandan",
      slug: "bolu-pandan",
      cat: "Bolu",
      featured: true,
      desc: "Bolu pandan lembut dengan aroma pandan asli.",
      variants: [
        ["Kecil", 45000],
        ["Sedang", 75000],
        ["Besar", 120000],
      ],
    },
    {
      name: "Bolu Cokelat",
      slug: "bolu-cokelat",
      cat: "Bolu",
      featured: true,
      desc: "Bolu cokelat kaya rasa, cocok untuk semua momen.",
      variants: [
        ["Kecil", 45000],
        ["Sedang", 75000],
        ["Besar", 125000],
      ],
    },
    {
      name: "Bolu Keju",
      slug: "bolu-keju",
      cat: "Bolu",
      featured: false,
      desc: "Bolu keju dengan topping keju melimpah.",
      variants: [
        ["Kecil", 50000],
        ["Sedang", 80000],
        ["Besar", 130000],
      ],
    },
    {
      name: "Bolen Pisang Cokelat",
      slug: "bolen-pisang-cokelat",
      cat: "Bolen",
      featured: true,
      desc: "Bolen pisang renyah isi cokelat premium.",
      variants: [
        ["Isi 5", 40000],
        ["Isi 10", 75000],
      ],
    },
    {
      name: "Bolen Pisang Keju",
      slug: "bolen-pisang-keju",
      cat: "Bolen",
      featured: false,
      desc: "Bolen pisang renyah isi keju gurih.",
      variants: [
        ["Isi 5", 42000],
        ["Isi 10", 78000],
      ],
    },
    {
      name: "Bolu Premium Marble",
      slug: "bolu-premium-marble",
      cat: "Premium",
      featured: true,
      desc: "Bolu premium dengan motif marble mewah.",
      variants: [
        ["Sedang", 95000],
        ["Besar", 150000],
      ],
    },
  ];

  for (const p of products) {
    const productRow = unwrap(
      await supabase
        .from("products")
        .upsert(
          {
            category_id: catIds[p.cat],
            name: p.name,
            slug: p.slug,
            description: p.desc,
            is_featured: p.featured,
            image_url: null,
          },
          { onConflict: "slug" }
        )
        .select("id")
        .single()
    );

    const variantRows = p.variants.map(([variant_name, price]) => ({
      product_id: productRow.id,
      variant_name,
      price,
    }));

    unwrap(
      await supabase
        .from("product_variants")
        .upsert(variantRows, { onConflict: "product_id,variant_name" })
    );
  }
  console.log("Katalog produk & varian di-seed.");
};

const financeSeed = async () => {
  const { count, error } = await supabase
    .from("bank_accounts")
    .select("id", { count: "exact", head: true });
  if (error) unwrap({ data: null, error });

  if (!count) {
    unwrap(
      await supabase.from("bank_accounts").insert({
        bank_name: "BCA",
        account_number: "1234567890",
        account_holder: "Homemade Opal",
      })
    );
  }

  const cats = ["Bahan Baku", "Operasional", "Kemasan", "Lain-lain"].map(
    (name) => ({ name })
  );
  unwrap(
    await supabase
      .from("expense_categories")
      .upsert(cats, { onConflict: "name", ignoreDuplicates: true })
  );
  console.log("Rekening bank & kategori pengeluaran di-seed.");
};

const settingsSeed = async () => {
  const settings = [
    {
      setting_key: "preorder_rules",
      setting_value: { minimum_days: 3, dp_percentage: 50, payment_expiry_hours: 2 },
      description: "Aturan Pre-Order",
    },
    {
      setting_key: "store_information",
      setting_value: {
        store_name: "Homemade Opal",
        timezone: "Asia/Jakarta",
        whatsapp: "",
        address: "",
      },
      description: "Informasi toko",
    },
    {
      setting_key: "operational_settings",
      setting_value: { allow_pickup: true, allow_delivery: true, delivery_fee: 15000 },
      description: "Pengaturan operasional",
    },
  ];

  unwrap(
    await supabase
      .from("store_settings")
      .upsert(settings, { onConflict: "setting_key", ignoreDuplicates: true })
  );
  console.log("Pengaturan toko di-seed.");
};

const scheduleSeed = async () => {
  const { count, error } = await supabase
    .from("order_schedules")
    .select("id", { count: "exact", head: true });
  if (error) unwrap({ data: null, error });
  if (count > 0) return;

  const base = new Date();
  base.setDate(base.getDate() + 3);
  const times = [
    ["08:00", "09:00"],
    ["10:00", "11:00"],
    ["13:00", "14:00"],
    ["15:00", "16:00"],
    ["17:00", "18:00"],
  ];

  const rows = [];
  for (let d = 0; d < 7; d++) {
    const date = new Date(base);
    date.setDate(base.getDate() + d);
    const schedule_date = date.toISOString().split("T")[0];
    for (const [start_time, end_time] of times) {
      rows.push({ schedule_date, start_time, end_time, capacity: 10 });
    }
  }

  unwrap(
    await supabase
      .from("order_schedules")
      .upsert(rows, {
        onConflict: "schedule_date,start_time,end_time",
        ignoreDuplicates: true,
      })
  );
  console.log("Jadwal pre-order 7 hari di-seed.");
};

const run = async () => {
  console.log("Menjalankan seed data ke Supabase ...");
  await adminSeed();
  await catalogSeed();
  await financeSeed();
  await settingsSeed();
  await scheduleSeed();
  console.log("Seed ke Supabase selesai.");
};

run().catch((error) => {
  console.error("Seed gagal:", error.message || error);
  process.exit(1);
});
