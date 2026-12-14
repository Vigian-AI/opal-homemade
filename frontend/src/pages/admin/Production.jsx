import { useEffect, useState } from "react";
import { adminApi, formatDate } from "../../services/apiService";
import { Spinner, EmptyState } from "../../components/common/Badges";

export default function Production() {
  const [rows, setRows] = useState([]);
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () =>
    adminApi
      .productionSummary(date || undefined)
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [date]);

  // Agregasi jumlah per produk+varian+jadwal
  const grouped = rows.reduce((acc, r) => {
    const key = `${r.product_name}|${r.variant_name}|${r.schedule_date || ""}|${r.start_time || ""}`;
    if (!acc[key]) acc[key] = { ...r, _key: key, quantity: 0 };
    acc[key].quantity += Number(r.total_quantity);
    return acc;
  }, {});

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl font-bold text-brand-dark">Produksi</h1>
      <div className="card flex max-w-md items-end gap-2 p-3">
        <div className="flex-1">
          <label className="label">Filter Tanggal Penerimaan</label>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        {date && (
          <button type="button" onClick={() => setDate("")} className="btn-ghost text-xs">
            Reset
          </button>
        )}
      </div>

      {Object.keys(grouped).length === 0 ? (
        <EmptyState title="Tidak ada produksi" desc="Belum ada pesanan yang perlu diproduksi." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Produk</th>
                <th className="px-4 py-3">Varian</th>
                <th className="px-4 py-3">Jumlah</th>
                <th className="px-4 py-3">Target</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(grouped).map((r) => (
                <tr key={r._key} className="border-t border-gray-100">
                  <td className="px-4 py-3 font-medium">{r.product_name}</td>
                  <td className="px-4 py-3">{r.variant_name}</td>
                  <td className="px-4 py-3 font-semibold text-brand">{r.quantity}</td>
                  <td className="px-4 py-3">
                    {formatDate(r.schedule_date)} {r.start_time?.slice(0, 5)}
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