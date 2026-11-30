import { useEffect, useState } from "react";
import { catalogApi, formatDate } from "../../services/apiService";
import { useToast } from "../common/Toast";

const Stars = ({ value = 0, size = "text-base" }) => (
  <span className={`${size} text-gold`}>
    {"★".repeat(value)}
    <span className="text-gray-300">{"★".repeat(5 - value)}</span>
  </span>
);

export default function Reviews({ productSlug }) {
  const toast = useToast();
  const [data, setData] = useState({ reviews: [], summary: { count: 0, average: 0 } });
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ order_code: "", whatsapp: "", rating: 5, comment: "" });

  const load = () =>
    catalogApi
      .reviews(productSlug)
      .then(setData)
      .catch(() => setData({ reviews: [], summary: { count: 0, average: 0 } }))
      .finally(() => setLoading(false));

  useEffect(() => {
    setLoading(true);
    load();
  }, [productSlug]);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await catalogApi.addReview(productSlug, { ...form, rating: Number(form.rating) });
      toast.success("Ulasan ditambahkan");
      setOpen(false);
      setForm({ order_code: "", whatsapp: "", rating: 5, comment: "" });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-brand-dark">Ulasan Pembeli</h2>
          <div className="mt-1 flex items-center gap-2 text-sm">
            <Stars value={Math.round(data.summary.average)} />
            <span className="font-medium">{data.summary.average}</span>
            <span className="text-gray-500">({data.summary.count} ulasan)</span>
          </div>
        </div>
        <button onClick={() => setOpen((o) => !o)} className="btn-outline text-sm">
          {open ? "Tutup" : "Tulis Ulasan"}
        </button>
      </div>

      {open && (
        <form onSubmit={submit} className="mb-4 space-y-3 rounded-lg bg-brand-light p-4">
          <p className="text-xs text-gray-600">
            Ulasan hanya bisa ditulis oleh pembeli produk ini yang sudah lunas. Masukkan kode
            pesanan & nomor WhatsApp saat checkout.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Kode Pesanan</label>
              <input
                className="input"
                value={form.order_code}
                onChange={(e) => setForm((f) => ({ ...f, order_code: e.target.value }))}
                placeholder="PO-..."
                required
              />
            </div>
            <div>
              <label className="label">Nomor WhatsApp</label>
              <input
                className="input"
                value={form.whatsapp}
                onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))}
                placeholder="08..."
                required
              />
            </div>
          </div>
          <div>
            <label className="label">Rating</label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => setForm((f) => ({ ...f, rating: n }))}
                  className={`text-2xl ${n <= form.rating ? "text-gold" : "text-gray-300"}`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Komentar</label>
            <textarea
              className="input"
              rows={2}
              value={form.comment}
              onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
              placeholder="Ceritakan pengalaman Anda"
            />
          </div>
          <button className="btn-primary text-sm" disabled={submitting}>
            {submitting ? "Mengirim..." : "Kirim Ulasan"}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">Memuat ulasan...</p>
      ) : data.reviews.length === 0 ? (
        <p className="text-sm text-gray-500">Belum ada ulasan. Jadilah yang pertama.</p>
      ) : (
        <ul className="space-y-3">
          {data.reviews.map((r) => (
            <li key={r.id} className="border-b border-gray-100 pb-3 last:border-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-800">{r.author_name}</span>
                  {r.is_verified && (
                    <span className="badge bg-green-100 text-green-800">Pembeli Terverifikasi</span>
                  )}
                </div>
                <Stars value={r.rating} size="text-sm" />
              </div>
              {r.variant_name && <p className="text-xs text-gray-500">{r.variant_name}</p>}
              {r.comment && <p className="mt-1 text-sm text-gray-700">{r.comment}</p>}
              <p className="mt-1 text-xs text-gray-400">{formatDate(r.created_at)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}