import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { adminApi, rupiah, formatDateTime, STATUS_LABELS } from "../../services/apiService";
import { StatusBadge, Spinner } from "../../components/common/Badges";

const StatCard = ({ label, value, accent }) => (
  <div className="card p-4">
    <p className="text-xs text-gray-500">{label}</p>
    <p className={`mt-1 text-2xl font-bold ${accent || "text-brand-dark"}`}>{value}</p>
  </div>
);

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.dashboard().then(setData).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;
  if (!data) return <p className="text-gray-500">Gagal memuat dashboard.</p>;

  const chartData = (data.sales_by_day || []).map((d) => ({
    date: new Date(d.date).toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
    total: Number(d.total),
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-2xl font-bold text-brand-dark">Dashboard</h1>
        <Link to="/admin/pesanan" className="btn-outline text-sm">
          Lihat Pesanan
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Penjualan Hari Ini" value={rupiah(data.total_income_today)} accent="text-brand" />
        <StatCard label="Pesanan Hari Ini" value={data.total_orders_today} />
        <StatCard label="Menunggu Verifikasi" value={data.waiting_verification} accent="text-amber-600" />
        <StatCard label="Dalam Produksi" value={data.in_production} accent="text-purple-600" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 font-semibold text-brand-dark">Penjualan 7 Hari Terakhir</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EDE5F2" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => rupiah(v)} />
              <Bar dataKey="total" fill="#732B88" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h2 className="mb-3 font-semibold text-brand-dark">Produk Terlaris</h2>
          {(data.top_products || []).length === 0 ? (
            <p className="text-sm text-gray-500">Belum ada penjualan.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {(data.top_products || []).map((p, idx) => (
                <li key={p.product_name} className="flex justify-between">
                  <span>
                    {idx + 1}. {p.product_name}
                  </span>
                  <span className="font-medium">{p.total_sold} terjual</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 border-t border-gray-100 pt-3">
            <h3 className="mb-2 text-sm font-semibold text-gray-700">Metode Penerimaan</h3>
            {(data.fulfillment || []).map((f) => (
              <div key={f.fulfillment_method} className="flex justify-between text-sm">
                <span className="capitalize">{f.fulfillment_method}</span>
                <span>{f.total}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-3 font-semibold text-brand-dark">Aktivitas Terbaru</h2>
        {(data.recent_activity || []).length === 0 ? (
          <p className="text-sm text-gray-500">Belum ada aktivitas.</p>
        ) : (
          <div className="space-y-2">
            {(data.recent_activity || []).map((a, idx) => (
              <div
                key={a.id ?? `${a.order_id}-${a.created_at}-${idx}`}
                className="flex items-center justify-between border-b border-gray-100 pb-2 text-sm last:border-0"
              >
                <div>
                  <span className="font-mono text-brand">{a.order_code}</span>
                  <span className="ml-2 text-gray-600">{a.description || STATUS_LABELS[a.status]}</span>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={a.status} />
                  <span className="text-xs text-gray-400">{formatDateTime(a.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}