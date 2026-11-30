import { useEffect, useState } from "react";
import { adminApi, rupiah } from "../../services/apiService";
import { Spinner, EmptyState } from "../../components/common/Badges";

export default function Customers() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      adminApi
        .customers(search || undefined)
        .then(setRows)
        .catch(() => setRows([]))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl font-bold text-brand-dark">Pelanggan</h1>
      <input
        className="input max-w-xs"
        placeholder="Cari nama / WhatsApp..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <EmptyState title="Belum ada pelanggan" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">WhatsApp</th>
                <th className="px-4 py-3">Pesanan</th>
                <th className="px-4 py-3">Total Belanja</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-t border-gray-100">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3">{c.whatsapp}</td>
                  <td className="px-4 py-3">{c.total_orders}</td>
                  <td className="px-4 py-3 font-semibold text-brand">{rupiah(c.total_spent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}