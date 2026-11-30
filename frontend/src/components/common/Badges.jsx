import { STATUS_LABELS, PAYMENT_LABELS, statusColor } from "../../services/api";

export const StatusBadge = ({ status }) => (
  <span className={`badge ${statusColor(status)}`}>{STATUS_LABELS[status] || status}</span>
);

export const PaymentBadge = ({ status }) => {
  const map = {
    unpaid: "bg-amber-100 text-amber-800",
    partially_paid: "bg-yellow-100 text-yellow-800",
    paid: "bg-green-100 text-green-800",
    refunded: "bg-gray-200 text-gray-700",
  };
  return <span className={`badge ${map[status] || "bg-gray-100"}`}>{PAYMENT_LABELS[status] || status}</span>;
};

export const Spinner = ({ label = "Memuat..." }) => (
  <div className="flex items-center justify-center gap-2 py-10 text-gray-500">
    <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
    {label}
  </div>
);

export const EmptyState = ({ title = "Tidak ada data", desc, action }) => (
  <div className="card flex flex-col items-center gap-2 p-10 text-center">
    <p className="font-medium text-gray-700">{title}</p>
    {desc && <p className="text-sm text-gray-500">{desc}</p>}
    {action}
  </div>
);