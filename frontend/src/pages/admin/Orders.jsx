import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminApi, rupiah, formatDate, STATUS_LABELS, PAYMENT_LABELS } from "../../services/apiService";
import { StatusBadge, PaymentBadge, Spinner, EmptyState } from "../../components/common/Badges";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: "", payment_status: "", search: "" });

  const load = () => {
    setLoading(true);
    adminApi
      .orders({
        status: filters.status || undefined,
        payment_status: filters.payment_status || undefined,
        search: filters.search || undefined,
      })
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [filters]);

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl font-bold text-brand-dark">Pesanan</h1>

      <div className="card flex flex-col gap-2 p-3 md:flex-row">
        <input
          className="input md:max-w-xs"
          placeholder="Cari kode / nama..."
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
        />
        <select
          className="input md:max-w-[200px]"
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
        >
          <option value="">Semua Status</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select
          className="input md:max-w-[200px]"
          value={filters.payment_status}
          onChange={(e) => setFilters((f) => ({ ...f, payment_status: e.target.value }))}
        >
          <option value="">Semua Pembayaran</option>
          {Object.entries(PAYMENT_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner />
      ) : orders.length === 0 ? (
        <EmptyState title="Tidak ada pesanan" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">Pelanggan</th>
                <th className="px-4 py-3">Jadwal</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Pembayaran</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-gray-100">
                  <td className="px-4 py-3 font-mono text-brand">{o.order_code}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{o.customer_name}</p>
                    <p className="text-xs text-gray-500">{o.whatsapp}</p>
                  </td>
                  <td className="px-4 py-3">
                    {formatDate(o.schedule_date)}
                    <br />
                    <span className="text-xs text-gray-500">{o.start_time?.slice(0, 5)}</span>
                  </td>
                  <td className="px-4 py-3">{rupiah(o.total_amount)}</td>
                  <td className="px-4 py-3">
                    <PaymentBadge status={o.payment_status} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.order_status} />
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/admin/pesanan/${o.id}`} className="text-brand hover:underline">
                      Detail
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}