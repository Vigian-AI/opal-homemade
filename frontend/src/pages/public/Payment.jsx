import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { catalogApi, orderApi, rupiah } from "../../services/apiService";
import { useToast } from "../../components/common/Toast";
import BrandIcon from "../../components/common/BrandIcon";

export default function Payment() {
  const { orderId } = useParams();
  const location = useLocation();
  const toast = useToast();

  const [order, setOrder] = useState(location.state?.order || null);
  const [banks, setBanks] = useState([]);
  const [bankId, setBankId] = useState("");
  const [paymentType, setPaymentType] = useState("dp");
  const [amount, setAmount] = useState("");
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!order) {
      try {
        setOrder(JSON.parse(localStorage.getItem("opal_last_order")));
      } catch {
        setOrder(null);
      }
    }
    catalogApi.bankAccounts().then(setBanks).catch(() => {});
  }, [order]);

  useEffect(() => {
    if (order) localStorage.setItem("opal_last_order", JSON.stringify(order));
  }, [order]);

  // Tentukan tipe pembayaran default & nominal otomatis berdasarkan status DP.
  useEffect(() => {
    if (!order) return;
    const dpApproved = ["partially_paid", "paid"].includes(order.payment_status);
    const type = dpApproved ? "settlement" : "dp";
    const expected =
      type === "dp"
        ? Number(order.dp_required)
        : Math.max(0, Number(order.total_amount) - Number(order.dp_required));
    setPaymentType(type);
    setAmount(String(expected));
  }, [order]);

  if (!order) {
    return (
      <div className="card p-8 text-center">
        <p className="mb-3 text-gray-600">Data pesanan tidak ditemukan.</p>
        <Link to="/pesanan?tab=lacak" className="btn-primary">
          Lihat &amp; Lacak Pesanan
        </Link>
      </div>
    );
  }

  const dpApproved = ["partially_paid", "paid"].includes(order.payment_status);
  const settlementAmount = Math.max(0, Number(order.total_amount) - Number(order.dp_required));
  const expectedAmount = paymentType === "dp" ? Number(order.dp_required) : settlementAmount;

  const setAmountFor = (type) => {
    setPaymentType(type);
    const expected = type === "dp" ? Number(order.dp_required) : settlementAmount;
    setAmount(String(expected));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error("Pilih file bukti transfer");
      return;
    }
    if (Number(amount) !== Number(expectedAmount)) {
      toast.error(`Nominal harus ${rupiah(expectedAmount)} sesuai tipe pembayaran`);
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("order_id", String(order.id));
      fd.append("payment_type", paymentType);
      fd.append("amount", String(expectedAmount));
      if (bankId) fd.append("bank_account_id", String(bankId));
      fd.append("image", file);
      await orderApi.uploadPayment(fd);
      toast.success("Bukti transfer diunggah, menunggu verifikasi admin");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="card border-t-4 border-t-gold p-6 text-center">
        <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-[3px] border border-stone-200 bg-surface">
          <BrandIcon name="payment-shield" size={24} />
        </div>
        <p className="text-sm text-gray-500">Pesanan</p>
        <p className="font-mono text-lg font-bold text-brand-dark">{order.order_code}</p>
        <p className="mt-3 text-sm text-gray-500">Total Tagihan</p>
        <p className="text-3xl font-bold text-brand">{rupiah(order.total_amount)}</p>
        <div className="mt-3 flex justify-center gap-6 text-sm">
          <div>
            <p className="text-gray-500">DP Wajib</p>
            <p className="font-semibold">{rupiah(order.dp_required)}</p>
          </div>
          <div>
            <p className="text-gray-500">Sisa</p>
            <p className="font-semibold">{rupiah(order.remaining_amount)}</p>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="mb-3 font-semibold text-brand-dark">Transfer ke Rekening</h2>
        <div className="space-y-2">
          {banks.length === 0 && <p className="text-sm text-gray-500">Belum ada rekening.</p>}
          {banks.map((b) => (
            <button
              type="button"
              key={b.id}
              onClick={() => setBankId(String(b.id))}
              className={`flex w-full items-center justify-between rounded-lg border p-3 text-left ${
                String(bankId) === String(b.id) ? "border-brand bg-brand-light" : "border-gray-300"
              }`}
            >
              <div>
                <p className="font-medium">{b.bank_name}</p>
                <p className="font-mono text-sm">{b.account_number}</p>
                <p className="text-xs text-gray-500">a.n. {b.account_holder}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={onSubmit} className="card space-y-3 p-6">
        <h2 className="font-semibold text-brand-dark">Unggah Bukti Transfer</h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setAmountFor("dp")}
            className={`btn flex-1 text-sm ${paymentType === "dp" ? "btn-primary" : "btn-outline"}`}
          >
            Bayar DP
          </button>
          <button
            type="button"
            disabled={!dpApproved}
            onClick={() => setAmountFor("settlement")}
            className={`btn flex-1 text-sm ${paymentType === "settlement" ? "btn-primary" : "btn-outline"}`}
          >
            Pelunasan{!dpApproved ? " (setelah DP)" : ""}
          </button>
        </div>
        <div>
          <label className="label">Nominal Transfer</label>
          <input className="input" type="number" value={amount} readOnly />
          <p className="mt-1 text-xs text-gray-500">
            Nominal otomatis sesuai tipe pembayaran.
          </p>
        </div>
        <div>
          <label className="label">File Bukti (JPG/PNG/WebP, maks 5MB)</label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="input"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </div>
        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? "Mengunggah..." : "Kirim Bukti Pembayaran"}
        </button>
      </form>

      <p className="text-center text-sm text-gray-500">
        Sudah transfer?{" "}
        <Link to="/pesanan?tab=lacak" className="font-medium text-brand hover:underline">
          Lacak status pesanan
        </Link>
      </p>
    </div>
  );
}