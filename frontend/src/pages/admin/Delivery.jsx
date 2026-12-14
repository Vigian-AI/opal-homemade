import { useEffect, useState } from "react";
import { adminApi, formatDate } from "../../services/apiService";
import { Spinner, EmptyState } from "../../components/common/Badges";
import { useToast } from "../../components/common/Toast";

const STATUS = {
  waiting: "Menunggu",
  assigned: "Ditugaskan",
  shipping: "Dikirim",
  delivered: "Diterima",
  failed: "Gagal",
};

export default function Delivery() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () =>
    adminApi
      .deliveries()
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const update = async (id, data) => {
    try {
      await adminApi.updateDelivery(id, data);
      toast.success("Pengiriman diperbarui");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl font-bold text-brand-dark">Pickup &amp; Delivery</h1>
      {rows.length === 0 ? (
        <EmptyState title="Belum ada pengiriman" desc="Pesanan dengan metode delivery akan tampil di sini." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((d) => (
            <div key={d.id} className="card p-4">
              <div className="flex items-center justify-between">
                <p className="font-mono text-sm text-brand">{d.order_code}</p>
                <span className="badge bg-cyan-100 text-cyan-800">{STATUS[d.delivery_status] || d.delivery_status}</span>
              </div>
              <p className="mt-1 text-sm font-medium">{d.recipient_name}</p>
              <p className="text-xs text-gray-500">{d.recipient_phone}</p>
              <p className="mt-1 text-sm text-gray-600">{d.address}</p>
              <p className="text-sm text-gray-600">
                {d.city} {d.postal_code}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {formatDate(d.schedule_date)} {d.start_time?.slice(0, 5)}
              </p>
              {(d.courier_name || d.tracking_number) && (
                <p className="mt-1 text-xs text-gray-600">
                  Kurir: {d.courier_name || "-"} {d.tracking_number ? `(${d.tracking_number})` : ""}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  disabled={d.delivery_status === "shipping" || d.delivery_status === "delivered"}
                  onClick={() => update(d.id, { delivery_status: "shipping" })}
                  className="btn-outline text-xs"
                >
                  Tandai Dikirim
                </button>
                <button
                  disabled={d.delivery_status === "delivered"}
                  onClick={() => update(d.id, { delivery_status: "delivered" })}
                  className="btn-primary text-xs"
                >
                  Tandai Diterima
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}