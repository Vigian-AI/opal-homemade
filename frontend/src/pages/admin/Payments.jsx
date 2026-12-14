import { useEffect, useState } from "react";
import { adminApi, rupiah, formatDateTime } from "../../services/apiService";
import { API_ORIGIN } from "../../services/api";
import { Spinner, EmptyState } from "../../components/common/Badges";
import { useToast } from "../../components/common/Toast";

const resolveProofUrl = (url) => {
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : `${API_ORIGIN}${url}`;
};

export default function Payments() {
  const toast = useToast();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = () =>
    adminApi
      .paymentsPending()
      .then(setPayments)
      .catch((err) => {
        setPayments([]);
        toast.error(err.message || "Gagal memuat data pembayaran");
      })
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const verify = async (id, status) => {
    const note = status === "rejected" ? prompt("Alasan penolakan (opsional):") || "" : "";
    setBusyId(id);
    try {
      await adminApi.verifyPayment(id, status, note);
      toast.success(status === "approved" ? "Pembayaran disetujui" : "Pembayaran ditolak");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl font-bold text-brand-dark">Verifikasi Pembayaran</h1>
      {payments.length === 0 ? (
        <EmptyState title="Tidak ada pembayaran menunggu" desc="Semua bukti transfer sudah diproses." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {payments.map((p) => (
            <div key={p.id} className="card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-sm text-brand">{p.order_code}</p>
                  <p className="text-xs text-gray-500">{p.customer_name} • {p.whatsapp}</p>
                </div>
                <span className="badge bg-amber-100 text-amber-800 capitalize">{p.payment_type}</span>
              </div>
              <div className="mt-3 flex items-end justify-between">
                <div>
                  <p className="text-xs text-gray-500">Nominal</p>
                  <p className="text-lg font-bold text-brand-dark">{rupiah(p.amount)}</p>
                  <p className="text-xs text-gray-400">{formatDateTime(p.created_at)}</p>
                </div>
                {p.proof_image && (
                  <a href={resolveProofUrl(p.proof_image)} target="_blank" rel="noreferrer">
                    <img
                      src={resolveProofUrl(p.proof_image)}
                      alt="bukti"
                      className="h-16 w-16 rounded-lg border object-cover"
                    />
                  </a>
                )}
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  disabled={busyId === p.id}
                  onClick={() => verify(p.id, "approved")}
                  className="btn-primary flex-1 text-sm"
                >
                  Setujui
                </button>
                <button
                  disabled={busyId === p.id}
                  onClick={() => verify(p.id, "rejected")}
                  className="btn flex-1 border border-red-300 text-sm text-red-600 hover:bg-red-50"
                >
                  Tolak
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}