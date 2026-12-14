import { useState } from "react";
import { orderApi, rupiah, formatDate, STATUS_LABELS, PAYMENT_LABELS } from "../../services/apiService";
import { StatusBadge, PaymentBadge } from "../../components/common/Badges";
import BrandIcon from "../../components/common/BrandIcon";

export default function Tracking() {
  const [orderCode, setOrderCode] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      setResult(await orderApi.track(orderCode.trim(), whatsapp.trim()));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-2 flex items-center gap-2.5">
        <BrandIcon name="tracking" size={28} />
        <h1 className="font-serif text-2xl font-bold text-brand-dark">Lacak Pesanan</h1>
      </div>
      <p className="mb-5 text-sm text-gray-600">
        Masukkan kode pesanan dan nomor WhatsApp yang digunakan saat checkout.
      </p>

      <form onSubmit={onSubmit} className="card space-y-3 border-t-4 border-t-gold p-5">
        <div>
          <label className="label">Kode Pesanan</label>
          <input
            className="input"
            value={orderCode}
            onChange={(e) => setOrderCode(e.target.value)}
            placeholder="PO-20261130-0001"
            required
          />
        </div>
        <div>
          <label className="label inline-flex items-center gap-1.5">
            <BrandIcon name="whatsapp" size={16} />
            <span>Nomor WhatsApp</span>
          </label>
          <input
            className="input"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="081234567890"
            required
          />
        </div>
        <button className="btn-primary w-full" disabled={loading}>
          {loading ? "Memeriksa..." : "Cek Status"}
        </button>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>

      {result && (
        <div className="card mt-5 space-y-3 p-5">
          <div className="flex items-center justify-between">
            <p className="font-mono font-bold text-brand-dark">{result.order_code}</p>
            <StatusBadge status={result.order_status} />
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-gray-500">Status Pembayaran</p>
              <PaymentBadge status={result.payment_status} />
            </div>
            <div>
              <p className="text-gray-500">Metode</p>
              <p className="font-medium capitalize">{result.fulfillment_method}</p>
            </div>
            <div>
              <p className="text-gray-500">Tanggal Penerimaan</p>
              <p className="font-medium">{formatDate(result.schedule_date)}</p>
            </div>
            <div>
              <p className="text-gray-500">Jam</p>
              <p className="font-medium">
                {result.start_time?.slice(0, 5)} - {result.end_time?.slice(0, 5)}
              </p>
            </div>
            <div>
              <p className="text-gray-500">Total</p>
              <p className="font-medium">{rupiah(result.total_amount)}</p>
            </div>
            <div>
              <p className="text-gray-500">Sisa Tagihan</p>
              <p className="font-medium">{rupiah(result.remaining_amount)}</p>
            </div>
          </div>
          <div className="rounded-lg bg-brand-light p-3 text-sm text-gray-700">
            {STATUS_LABELS[result.order_status]} — {PAYMENT_LABELS[result.payment_status]}
          </div>
        </div>
      )}
    </div>
  );
}