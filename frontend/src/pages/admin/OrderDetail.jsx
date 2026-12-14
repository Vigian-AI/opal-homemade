import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { adminApi, rupiah, formatDate, formatDateTime, STATUS_LABELS } from "../../services/apiService";
import { StatusBadge, PaymentBadge, Spinner } from "../../components/common/Badges";
import BrandIcon from "../../components/common/BrandIcon";
import { useToast } from "../../components/common/Toast";

const CANCELLABLE_STATUSES = ["waiting_payment", "waiting_verification", "confirmed", "in_production"];

const getStageIndex = (status) => {
  if (["shipping", "completed"].includes(status)) return 2;
  if (["in_production", "ready"].includes(status)) return 1;
  if (["waiting_payment", "waiting_verification", "confirmed"].includes(status)) return 0;
  return -1;
};

export default function OrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [stageNote, setStageNote] = useState("");

  const load = () =>
    adminApi
      .order(id)
      .then(setOrder)
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    adminApi
      .order(id)
      .then((data) => {
        if (!ignore) setOrder(data);
      })
      .catch(() => {
        if (!ignore) setOrder(null);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  const changeStatus = async (status, defaultNote) => {
    let note = stageNote.trim() || defaultNote || "";
    if (status === "cancelled") {
      if (!confirm("Batalkan pesanan ini?")) return;
      note = prompt("Alasan pembatalan (opsional):") || "";
    }
    setBusy(true);
    try {
      await adminApi.updateOrderStatus(id, status, note || undefined);
      setStageNote("");
      toast.success("Tahap pesanan diperbarui");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;
  if (!order) return <p className="text-gray-500">Pesanan tidak ditemukan.</p>;

  const stageIdx = getStageIndex(order.order_status);
  const canProcess = stageIdx === 0;
  const canShip = stageIdx === 1;
  const canCancel = CANCELLABLE_STATUSES.includes(order.order_status);

  return (
    <div className="space-y-4">
      <Link to="/admin/pesanan" className="text-sm text-brand hover:underline">
        &larr; Kembali
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-mono text-xl font-bold text-brand-dark">{order.order_code}</h1>
          <p className="text-sm text-gray-500">Dibuat {formatDateTime(order.created_at)}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={order.order_status} />
          <PaymentBadge status={order.payment_status} />
        </div>
      </div>

      {stageIdx >= 0 && (
        <div className="card space-y-4 border-t-4 border-t-gold p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-base font-bold text-brand-dark">
                Tahap Lacak Pesanan
              </h2>
              <p className="text-xs text-gray-500">
                Tahap 1 otomatis saat pesanan masuk. Admin menginput Tahap 2 (Pesanan Diproses) dan Tahap 3 (Pesanan Dikirim).
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { step: 1, label: "Pesanan Diterima", icon: "orders-receipt", sub: "Otomatis" },
              { step: 2, label: "Pesanan Diproses", icon: "oven-production", sub: "Input Admin" },
              { step: 3, label: "Pesanan Dikirim", icon: "delivery", sub: "Input Admin" },
            ].map((st, idx) => {
              const active = idx <= stageIdx;
              const current = idx === stageIdx;
              return (
                <div
                  key={st.step}
                  className={`flex items-center gap-3 rounded-[4px] border p-3 ${
                    current
                      ? "border-brand bg-brand-light/60"
                      : active
                      ? "border-stone-200 bg-white"
                      : "border-stone-200 bg-surface opacity-60"
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] border border-stone-200 bg-white">
                    <BrandIcon name={st.icon} size={20} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-brand-dark">
                      {st.step}. {st.label}
                    </p>
                    <p className="text-[11px] text-gray-500">{st.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {(canProcess || canShip || canCancel) && (
            <div className="space-y-3 border-t border-brand-muted/70 pt-3">
              {(canProcess || canShip) && (
                <div>
                  <label className="label text-xs">Catatan untuk Pelanggan (opsional)</label>
                  <input
                    className="input"
                    value={stageNote}
                    onChange={(e) => setStageNote(e.target.value)}
                    placeholder="Contoh: Kue sedang dipanggang / Dikirim via kurir toko"
                  />
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {canProcess && (
                  <button
                    disabled={busy}
                    onClick={() => changeStatus("in_production", "Pesanan sedang diproses oleh dapur Homemade Opal")}
                    className="btn-primary text-sm"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded bg-white/95">
                      <BrandIcon name="oven-production" size={14} />
                    </span>
                    <span>Input Tahap 2: Pesanan Diproses</span>
                  </button>
                )}
                {canShip && (
                  <button
                    disabled={busy}
                    onClick={() => changeStatus("shipping", "Pesanan telah dikirim oleh Homemade Opal")}
                    className="btn-gold text-sm"
                  >
                    <BrandIcon name="delivery" size={16} />
                    <span>Input Tahap 3: Pesanan Dikirim</span>
                  </button>
                )}
                {canCancel && (
                  <button
                    disabled={busy}
                    onClick={() => changeStatus("cancelled")}
                    className="btn border border-red-300 text-sm text-red-600 hover:bg-red-50"
                  >
                    Batalkan Pesanan
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-3 font-semibold text-brand-dark">Item Pesanan</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="py-2">Produk</th>
                <th className="py-2">Varian</th>
                <th className="py-2">Qty</th>
                <th className="py-2 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((it) => (
                <tr key={it.id} className="border-t border-gray-100">
                  <td className="py-2">{it.product_name}</td>
                  <td className="py-2">{it.variant_name}</td>
                  <td className="py-2">{it.quantity}</td>
                  <td className="py-2 text-right">{rupiah(it.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 space-y-1 border-t border-gray-200 pt-3 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{rupiah(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Ongkir</span>
              <span>{rupiah(order.delivery_fee)}</span>
            </div>
            <div className="flex justify-between font-bold text-brand-dark">
              <span>Total</span>
              <span>{rupiah(order.total_amount)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Dibayar</span>
              <span>{rupiah(order.amount_paid)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Sisa</span>
              <span>{rupiah(order.remaining_amount)}</span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5 text-sm">
            <h2 className="mb-2 font-semibold text-brand-dark">Pelanggan</h2>
            <p className="font-medium">{order.customer_name}</p>
            <p className="text-gray-600">{order.whatsapp}</p>
            {order.customer_email && <p className="text-gray-600">{order.customer_email}</p>}
            <div className="mt-3">
              <p className="text-gray-500">Penerimaan</p>
              <p className="font-medium capitalize">{order.fulfillment_method}</p>
              <p>
                {formatDate(order.schedule_date)} {order.start_time?.slice(0, 5)}-{order.end_time?.slice(0, 5)}
              </p>
            </div>
            {order.customer_note && (
              <div className="mt-3">
                <p className="text-gray-500">Catatan</p>
                <p>{order.customer_note}</p>
              </div>
            )}
            {order.delivery && (
              <div className="mt-3 border-t border-gray-100 pt-3">
                <p className="text-gray-500">Alamat Pengiriman</p>
                <p>{order.delivery.recipient_name}</p>
                <p>{order.delivery.address}</p>
                <p>
                  {order.delivery.city} {order.delivery.postal_code}
                </p>
              </div>
            )}
          </div>

          <div className="card p-5">
            <h2 className="mb-2 font-semibold text-brand-dark">Pembayaran</h2>
            {order.payments.length === 0 && <p className="text-sm text-gray-500">Belum ada.</p>}
            {order.payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between border-b border-gray-100 py-2 text-sm last:border-0">
                <div>
                  <p className="font-medium capitalize">{p.payment_type}</p>
                  <p className="text-gray-500">{rupiah(p.amount)}</p>
                </div>
                <span
                  className={`badge ${
                    p.verification_status === "approved"
                      ? "bg-green-100 text-green-800"
                      : p.verification_status === "rejected"
                      ? "bg-red-100 text-red-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {p.verification_status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-3 font-semibold text-brand-dark">Riwayat Status</h2>
        <ol className="space-y-2 text-sm">
          {order.history.map((h) => (
            <li key={h.id} className="flex items-start gap-3">
              <span className="mt-1 h-2 w-2 rounded-full bg-brand" />
              <div>
                <p className="font-medium">{STATUS_LABELS[h.status]}</p>
                {h.description && <p className="text-gray-600">{h.description}</p>}
                <p className="text-xs text-gray-400">{formatDateTime(h.created_at)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}