import { useEffect, useState } from "react";
import { adminApi, formatDate } from "../../services/apiService";
import { Spinner, EmptyState } from "../../components/common/Badges";
import { useToast } from "../../components/common/Toast";

const Stars = ({ value }) => (
  <span className="text-gold">
    {"★".repeat(value)}
    <span className="text-gray-300">{"★".repeat(5 - value)}</span>
  </span>
);

export default function Reviews() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () =>
    adminApi
      .reviews()
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const onDelete = async (r) => {
    if (!confirm("Hapus ulasan ini?")) return;
    try {
      await adminApi.deleteReview(r.id);
      toast.success("Ulasan dihapus");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl font-bold text-brand-dark">Ulasan Produk</h1>
      {rows.length === 0 ? (
        <EmptyState title="Belum ada ulasan" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((r) => (
            <div key={r.id} className="card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-800">{r.author_name}</p>
                  <p className="text-xs text-gray-500">{r.product_name}</p>
                </div>
                <Stars value={r.rating} />
              </div>
              {r.comment && <p className="mt-2 text-sm text-gray-700">{r.comment}</p>}
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-gray-400">{formatDate(r.created_at)}</span>
                <button onClick={() => onDelete(r)} className="text-sm text-red-600 hover:underline">
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}