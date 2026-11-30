import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { catalogApi, orderApi, rupiah, formatDate } from "../../services/apiService";
import { useCart } from "../../contexts/CartContext";
import { useToast } from "../../components/common/Toast";
import { EmptyState, Spinner } from "../../components/common/Badges";

export default function Checkout() {
  const navigate = useNavigate();
  const { items, subtotal, count, clear } = useCart();
  const toast = useToast();

  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    whatsapp: "",
    email: "",
    fulfillment_method: "pickup",
    schedule_id: "",
    customer_note: "",
    recipient_name: "",
    recipient_phone: "",
    address: "",
    city: "",
    postal_code: "",
  });

  const deliveryFee = form.fulfillment_method === "delivery" ? 15000 : 0;
  const total = subtotal + deliveryFee;

  useEffect(() => {
    catalogApi
      .schedules()
      .then(setSchedules)
      .catch(() => setSchedules([]))
      .finally(() => setLoading(false));
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Kelompokkan slot berdasarkan tanggal
  const grouped = useMemo(() => {
    const map = {};
    for (const s of schedules) {
      const date = s.schedule_date;
      if (!map[date]) map[date] = [];
      map[date].push(s);
    }
    return map;
  }, [schedules]);

  const dates = Object.keys(grouped);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (count === 0) return;
    if (!form.schedule_id) {
      toast.error("Pilih tanggal & jam penerimaan");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        items: items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })),
        customer: { name: form.name, whatsapp: form.whatsapp, email: form.email || null },
        schedule_id: Number(form.schedule_id),
        fulfillment_method: form.fulfillment_method,
        customer_note: form.customer_note || null,
      };
      if (form.fulfillment_method === "delivery") {
        payload.delivery = {
          recipient_name: form.recipient_name,
          recipient_phone: form.recipient_phone || form.whatsapp,
          address: form.address,
          city: form.city,
          postal_code: form.postal_code || null,
        };
      }
      const order = await orderApi.checkout(payload);
      clear();
      toast.success("Pesanan dibuat, lanjut ke pembayaran");
      navigate(`/pembayaran/${order.id}`, { state: { order } });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (count === 0) {
    return (
      <EmptyState
        title="Keranjang kosong"
        desc="Tambahkan produk sebelum checkout."
        action={
          <a href="/katalog" className="btn-primary mt-2">
            Lihat Katalog
          </a>
        }
      />
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <div className="card p-5">
          <h2 className="mb-3 font-semibold text-brand-dark">Data Pemesan</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Nama</label>
              <input className="input" value={form.name} onChange={set("name")} required />
            </div>
            <div>
              <label className="label">Nomor WhatsApp</label>
              <input className="input" value={form.whatsapp} onChange={set("whatsapp")} required />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Email (opsional)</label>
              <input className="input" value={form.email} onChange={set("email")} />
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-3 font-semibold text-brand-dark">Metode Penerimaan</h2>
          <div className="flex gap-3">
            {[
              ["pickup", "Ambil di Toko"],
              ["delivery", "Diantar ke Alamat"],
            ].map(([val, label]) => (
              <button
                type="button"
                key={val}
                onClick={() => setForm((f) => ({ ...f, fulfillment_method: val }))}
                className={`flex-1 rounded-lg border px-4 py-3 text-sm ${
                  form.fulfillment_method === val
                    ? "border-brand bg-brand-light text-brand"
                    : "border-gray-300"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {form.fulfillment_method === "delivery" && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Nama Penerima</label>
                <input className="input" value={form.recipient_name} onChange={set("recipient_name")} required />
              </div>
              <div>
                <label className="label">Telepon Penerima</label>
                <input className="input" value={form.recipient_phone} onChange={set("recipient_phone")} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Alamat</label>
                <input className="input" value={form.address} onChange={set("address")} required />
              </div>
              <div>
                <label className="label">Kota</label>
                <input className="input" value={form.city} onChange={set("city")} required />
              </div>
              <div>
                <label className="label">Kode Pos</label>
                <input className="input" value={form.postal_code} onChange={set("postal_code")} />
              </div>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="mb-3 font-semibold text-brand-dark">Jadwal Penerimaan</h2>
          {loading ? (
            <Spinner />
          ) : dates.length === 0 ? (
            <p className="text-sm text-gray-500">Belum ada jadwal tersedia.</p>
          ) : (
            <div className="space-y-4">
              {dates.map((date) => (
                <div key={date}>
                  <p className="mb-2 text-sm font-medium text-gray-700">{formatDate(date)}</p>
                  <div className="flex flex-wrap gap-2">
                    {grouped[date].map((s) => {
                      const disabled = s.remaining <= 0;
                      const selected = String(form.schedule_id) === String(s.id);
                      return (
                        <button
                          type="button"
                          key={s.id}
                          disabled={disabled}
                          onClick={() => setForm((f) => ({ ...f, schedule_id: s.id }))}
                          className={`rounded-lg border px-3 py-2 text-sm ${
                            selected
                              ? "border-brand bg-brand text-white"
                              : disabled
                              ? "cursor-not-allowed border-gray-200 text-gray-300 line-through"
                              : "border-gray-300 text-gray-700 hover:border-brand"
                          }`}
                        >
                          {s.start_time?.slice(0, 5)}
                          <span className="ml-1 text-xs opacity-70">
                            ({disabled ? "penuh" : `sisa ${s.remaining}`})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-4">
            <label className="label">Catatan Tambahan</label>
            <textarea
              className="input"
              rows={2}
              value={form.customer_note}
              onChange={set("customer_note")}
              placeholder="Contoh: kurangi gula, tulis ucapan ulang tahun"
            />
          </div>
        </div>
      </div>

      <div className="h-fit card p-5">
        <h2 className="mb-3 font-semibold text-brand-dark">Ringkasan</h2>
        <div className="space-y-2 text-sm">
          {items.map((i) => (
            <div key={i.variant_id} className="flex justify-between">
              <span>
                {i.product_name} ({i.variant_name}) x{i.quantity}
              </span>
              <span>{rupiah(i.price * i.quantity)}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-between border-t border-gray-200 pt-3 text-sm">
          <span>Subtotal</span>
          <span>{rupiah(subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>Ongkir</span>
          <span>{rupiah(deliveryFee)}</span>
        </div>
        <div className="mt-3 flex justify-between border-t border-gray-200 pt-3 text-lg font-bold text-brand-dark">
          <span>Total</span>
          <span>{rupiah(total)}</span>
        </div>
        <p className="mt-2 text-xs text-gray-500">
          DP wajib 50% = {rupiah(total * 0.5)} setelah pesanan dibuat.
        </p>
        <button type="submit" disabled={submitting} className="btn-primary mt-4 w-full">
          {submitting ? "Memproses..." : "Buat Pesanan"}
        </button>
      </div>
    </form>
  );
}