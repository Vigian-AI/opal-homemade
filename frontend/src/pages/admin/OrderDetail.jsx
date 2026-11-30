import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { adminApi, rupiah, formatDate, formatDateTime, STATUS_LABELS } from "../../services/apiService";
import { StatusBadge, PaymentBadge, Spinner } from "../../components/common/Badges";
import { useToast } from "../../components/common/Toast";

const NEXT_ACTIONS = {
  waiting_verification: [],
  confirmed: [{ status: "in_production", label: "Mulai Produksi" }],
  in_production: [{ status: "ready", label: "Tandai Siap" }],
  ready: [
    { status: "shipping", label: "Kirim" },
    { status: "completed", label: "Selesai (Pickup)" },
  ],
  shipping: [{ status: "completed", label: "Selesai" }],
};

export default function OrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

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

  const changeStatus = async (status) => {
    setBusy(true);
    try {
      await adminApi.updateOrderStatus(id, status);
      toast.success("Status diperbarui");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;
  if (!order) return <p className="text-gray-500">Pesanan tidak ditemukan.</p>;

  const actions = NEXT_ACTIONS[order.order_status] || [];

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

      {actions.length > 0 && (
        <div className="card flex flex-wrap gap-2 p-4">
          {actions.map((a) => (
            <button
              key={a.status}
              disabled={busy}
              onClick={() => changeStatus(a.status)}
              className="btn-primary text-sm"
            >
              {a.label}
            </button>
          ))}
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