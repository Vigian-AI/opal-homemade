import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import {
  orderApi,
  rupiah,
  formatDate,
  formatDateTime,
} from "../../services/apiService";
import {
  PaymentBadge,
  Spinner,
  EmptyState,
} from "../../components/common/Badges";
import BrandIcon from "../../components/common/BrandIcon";

const TRACK_STAGES = [
  {
    step: 1,
    key: "received",
    label: "Pesanan Diterima",
    desc: "Pesanan Anda telah masuk ke sistem Homemade Opal.",
    icon: "orders-receipt",
    statuses: ["waiting_payment", "waiting_verification", "confirmed"],
  },
  {
    step: 2,
    key: "processed",
    label: "Pesanan Diproses",
    desc: "Pesanan sedang diproses oleh dapur Homemade Opal.",
    icon: "oven-production",
    statuses: ["in_production", "ready"],
  },
  {
    step: 3,
    key: "shipped",
    label: "Pesanan Dikirim",
    desc: "Pesanan telah dikirim sesuai jadwal penerimaan Anda.",
    icon: "delivery",
    statuses: ["shipping", "completed"],
  },
];

const getTrackStageIndex = (orderStatus) => {
  if (["shipping", "completed"].includes(orderStatus)) return 2;
  if (["in_production", "ready"].includes(orderStatus)) return 1;
  if (["waiting_payment", "waiting_verification", "confirmed"].includes(orderStatus)) return 0;
  return -1;
};

const getTrackStageLabel = (orderStatus) => {
  if (orderStatus === "cancelled") return "Dibatalkan";
  if (orderStatus === "expired") return "Kedaluwarsa";
  const idx = getTrackStageIndex(orderStatus);
  return idx >= 0 ? TRACK_STAGES[idx].label : "Pesanan Diterima";
};

const getStageHistoryEntry = (history = [], statuses = []) => {
  if (!Array.isArray(history)) return null;
  const matches = history.filter((h) => statuses.includes(h.status));
  return matches.length > 0 ? matches[matches.length - 1] : null;
};

export default function Orders() {
  const { customer } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") === "lacak" ? "lacak" : "daftar";

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const [orderCode, setOrderCode] = useState(searchParams.get("code") || "");
  const [whatsapp, setWhatsapp] = useState(customer?.whatsapp || "");
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState("");
  const [trackingLoading, setTrackingLoading] = useState(false);

  useEffect(() => {
    if (customer?.whatsapp && !whatsapp) {
      setWhatsapp(customer.whatsapp);
    }
  }, [customer, whatsapp]);

  useEffect(() => {
    setLoadingOrders(true);
    orderApi
      .myOrders()
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, []);

  const switchTab = (tab) => {
    setSearchParams(tab === "lacak" ? { tab: "lacak" } : {});
  };

  const runTrack = async (codeValue, waValue) => {
    setTrackingLoading(true);
    setTrackError("");
    setTrackResult(null);
    try {
      const data = await orderApi.track(codeValue.trim(), waValue.trim());
      setTrackResult(data);
    } catch (err) {
      setTrackError(err.message);
    } finally {
      setTrackingLoading(false);
    }
  };

  const onSubmitTrack = async (e) => {
    e.preventDefault();
    await runTrack(orderCode, whatsapp);
  };

  const openOrderTracking = (order) => {
    const wa = order.whatsapp || customer?.whatsapp || "";
    setOrderCode(order.order_code);
    setWhatsapp(wa);
    setSearchParams({ tab: "lacak", code: order.order_code });
    if (wa) runTrack(order.order_code, wa);
  };

  const currentStageIdx = trackResult
    ? getTrackStageIndex(trackResult.order_status)
    : -1;

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2.5">
          <BrandIcon name="orders-receipt" size={26} />
          <h1 className="font-serif text-2xl font-bold text-brand-dark md:text-3xl">
            Pesanan Saya
          </h1>
        </div>
        <p className="mt-1 text-sm text-gray-600">
          Pantau riwayat Pre-Order dan lacak tahapan pesanan Anda secara langsung.
        </p>
      </div>

      <div className="flex gap-6 border-b border-stone-200">
        <button
          type="button"
          onClick={() => switchTab("daftar")}
          className={`inline-flex items-center gap-2 border-b-2 pb-2.5 text-sm font-semibold transition-colors ${
            activeTab === "daftar"
              ? "border-brand text-brand-dark"
              : "border-transparent text-gray-500 hover:text-brand-dark"
          }`}
        >
          <BrandIcon name="orders-receipt" size={16} />
          <span>Daftar Pesanan</span>
        </button>
        <button
          type="button"
          onClick={() => switchTab("lacak")}
          className={`inline-flex items-center gap-2 border-b-2 pb-2.5 text-sm font-semibold transition-colors ${
            activeTab === "lacak"
              ? "border-brand text-brand-dark"
              : "border-transparent text-gray-500 hover:text-brand-dark"
          }`}
        >
          <BrandIcon name="tracking" size={16} />
          <span>Lacak Pesanan</span>
        </button>
      </div>

      {activeTab === "daftar" ? (
        loadingOrders ? (
          <Spinner />
        ) : orders.length === 0 ? (
          <EmptyState
            illustration="empty-cart"
            title="Belum ada pesanan"
            desc="Pesanan Pre-Order Anda akan muncul di sini setelah checkout."
            action={
              <Link to="/katalog" className="btn-primary mt-2">
                <BrandIcon name="catalog" size={17} />
                <span>Lihat Katalog</span>
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {orders.map((o) => {
              const needsPayment =
                o.payment_status !== "paid" &&
                !["cancelled", "expired"].includes(o.order_status);
              const stageLabel = getTrackStageLabel(o.order_status);
              const isStopped = ["cancelled", "expired"].includes(o.order_status);
              return (
                <div
                  key={o.id}
                  className="card flex flex-col gap-4 p-5 transition hover:border-gold/70 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-base font-bold text-brand-dark">
                        {o.order_code}
                      </span>
                      <span
                        className={`badge ${
                          isStopped
                            ? "bg-red-100 text-red-800"
                            : "bg-brand-light text-brand-dark ring-1 ring-brand-muted"
                        }`}
                      >
                        {stageLabel}
                      </span>
                      <PaymentBadge status={o.payment_status} />
                    </div>
                    <p className="text-sm text-gray-600">
                      Jadwal:{" "}
                      <span className="font-medium text-ink">
                        {formatDate(o.schedule_date)}{" "}
                        {o.start_time?.slice(0, 5)} - {o.end_time?.slice(0, 5)}
                      </span>{" "}
                      &bull;{" "}
                      <span className="capitalize">{o.fulfillment_method}</span>
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      <span>
                        Total:{" "}
                        <strong className="text-brand-dark">
                          {rupiah(o.total_amount)}
                        </strong>
                      </span>
                      {Number(o.remaining_amount) > 0 && (
                        <span className="text-gray-600">
                          Sisa tagihan:{" "}
                          <strong className="text-brand">
                            {rupiah(o.remaining_amount)}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openOrderTracking(o)}
                      className="btn-outline py-2 text-xs"
                    >
                      <BrandIcon name="tracking" size={16} />
                      <span>Lacak</span>
                    </button>
                    {needsPayment && (
                      <Link
                        to={`/pembayaran/${o.id}`}
                        state={{ order: o }}
                        className="btn-gold py-2 text-xs"
                      >
                        <BrandIcon name="payment-shield" size={16} />
                        <span>Bayar / Bukti</span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="max-w-2xl space-y-5">
          <form
            onSubmit={onSubmitTrack}
            className="card space-y-3 border-t-4 border-t-gold p-5"
          >
            <div className="flex items-center gap-2">
              <BrandIcon name="tracking" size={22} />
              <h2 className="font-serif text-lg font-bold text-brand-dark">
                Lacak Status Pesanan
              </h2>
            </div>
            <p className="text-sm text-gray-600">
              Masukkan kode pesanan dan nomor WhatsApp untuk melihat status pesanan Anda.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Kode Pesanan</label>
                <input
                  className="input"
                  value={orderCode}
                  onChange={(e) => setOrderCode(e.target.value)}
                  placeholder="PO-20261213-0001"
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
            </div>
            <button className="btn-primary w-full" disabled={trackingLoading}>
              {trackingLoading ? "Memeriksa..." : "Cek Status Pesanan"}
            </button>
            {trackError && <p className="text-sm text-red-600">{trackError}</p>}
          </form>

          {trackResult && (
            <div className="card space-y-5 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-muted/70 pb-4">
                <div>
                  <p className="text-xs text-gray-500">Kode Pesanan</p>
                  <p className="font-mono text-lg font-bold text-brand-dark">
                    {trackResult.order_code}
                  </p>
                </div>
                <span
                  className={`badge px-3 py-1 text-xs ${
                    currentStageIdx < 0
                      ? "bg-red-100 text-red-800"
                      : "border border-gold/50 bg-gold-light text-brand-dark"
                  }`}
                >
                  {getTrackStageLabel(trackResult.order_status)}
                </span>
              </div>

              {currentStageIdx >= 0 ? (
                <ol className="space-y-4">
                  {TRACK_STAGES.map((stage, idx) => {
                    const isDone = idx <= currentStageIdx;
                    const isCurrent = idx === currentStageIdx;
                    const hist = getStageHistoryEntry(trackResult.history, stage.statuses);
                    const timestamp =
                      idx === 0
                        ? hist?.created_at || trackResult.created_at
                        : hist?.created_at;

                    return (
                      <li
                        key={stage.key}
                        className={`flex items-start gap-3.5 rounded-[4px] border p-3.5 transition ${
                          isCurrent
                            ? "border-brand bg-brand-light/50"
                            : isDone
                            ? "border-stone-200 bg-white"
                            : "border-stone-200 bg-surface opacity-60"
                        }`}
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] ${
                            isDone
                              ? "border border-brand bg-white"
                              : "border border-stone-200 bg-stone-50"
                          }`}
                        >
                          <BrandIcon name={stage.icon} size={22} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p
                              className={`font-serif text-base font-bold ${
                                isDone ? "text-brand-dark" : "text-gray-500"
                              }`}
                            >
                              {stage.step}. {stage.label}
                            </p>
                            {isDone && (
                              <span className="badge bg-brand text-white">
                                {isCurrent ? "Saat Ini" : "Selesai"}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-sm text-gray-600">
                            {isDone && hist?.description ? hist.description : stage.desc}
                          </p>
                          {isDone && timestamp && (
                            <p className="mt-1 text-xs text-gray-400">
                              {formatDateTime(timestamp)}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="rounded-[4px] border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  Pesanan ini berstatus{" "}
                  <strong>{getTrackStageLabel(trackResult.order_status)}</strong>.
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 border-t border-brand-muted/70 pt-4 text-sm">
                <div>
                  <p className="text-gray-500">Tanggal Penerimaan</p>
                  <p className="font-medium">
                    {formatDate(trackResult.schedule_date)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">Jam</p>
                  <p className="font-medium">
                    {trackResult.start_time?.slice(0, 5)} -{" "}
                    {trackResult.end_time?.slice(0, 5)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">Total</p>
                  <p className="font-medium">
                    {rupiah(trackResult.total_amount)}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">Pembayaran</p>
                  <PaymentBadge status={trackResult.payment_status} />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
