import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import BrandIcon from "../common/BrandIcon";

const groups = [
  {
    title: "Dashboard",
    items: [{ to: "/admin", label: "Ringkasan", icon: "dashboard", end: true }],
  },
  {
    title: "Operasional",
    items: [
      { to: "/admin/pesanan", label: "Pesanan", icon: "orders-receipt" },
      { to: "/admin/pembayaran", label: "Pembayaran", icon: "payment-shield" },
      { to: "/admin/jadwal", label: "Jadwal Pre-Order", icon: "calendar-preorder" },
      { to: "/admin/produksi", label: "Produksi", icon: "oven-production" },
      { to: "/admin/pengiriman", label: "Pickup & Delivery", icon: "delivery" },
    ],
  },
  {
    title: "Master Data",
    items: [
      { to: "/admin/produk", label: "Produk & Kategori", icon: "catalog" },
      { to: "/admin/pelanggan", label: "Pelanggan", icon: "customers" },
      { to: "/admin/ulasan", label: "Ulasan", icon: "reviews-star" },
    ],
  },
  {
    title: "Laporan",
    items: [{ to: "/admin/laporan", label: "Penjualan & Keuangan", icon: "reports-chart" }],
  },
  {
    title: "Pengaturan",
    items: [{ to: "/admin/pengaturan", label: "Pengaturan Toko", icon: "settings" }],
  },
];

export default function AdminLayout() {
  const { admin, adminLogout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    adminLogout();
    navigate("/admin/login");
  };

  return (
    <div className="flex min-h-screen bg-surface">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-brand-dark/20 bg-brand-dark text-white md:flex">
        <div className="flex items-center gap-2.5 border-b border-gold/25 px-5 py-5">
          <img
            src="/assets/brand/logo-compact.svg"
            alt="Homemade Opal"
            className="h-11 w-auto shrink-0"
          />
          <div>
            <p className="font-serif text-sm font-bold leading-tight text-white">Homemade Opal</p>
            <p className="text-[11px] font-medium text-gold-light/80">Admin System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-gold-light/50">
                {g.title}
              </p>
              {g.items.map((it) => (
                <NavLink
                  key={it.to}
                  to={it.to}
                  end={it.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-r-[3px] border-l-2 px-3 py-2 text-sm transition ${
                      isActive
                        ? "border-gold-bright bg-white/15 font-semibold text-white"
                        : "border-transparent text-white/75 hover:bg-white/10 hover:text-white"
                    }`
                  }
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px] bg-white/95">
                    <BrandIcon name={it.icon} size={15} />
                  </span>
                  <span>{it.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-brand-muted/80 bg-white px-4 py-3">
          <div className="md:hidden">
            <Link to="/" className="flex items-center gap-2 font-serif font-bold text-brand-dark">
              <img src="/assets/brand/logo-compact.svg" alt="Homemade Opal" className="h-8 w-auto" />
              <span>Opal Admin</span>
            </Link>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className="text-right text-sm">
              <p className="font-medium text-gray-800">{admin?.name}</p>
              <p className="text-xs capitalize text-gray-500">{admin?.role}</p>
            </div>
            <button onClick={onLogout} className="btn-ghost text-sm">
              Keluar
            </button>
          </div>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b border-gray-200 bg-white px-2 py-2 md:hidden">
          {groups.flatMap((g) => g.items).map((it) => (
            <NavLink
              key={it.to}
              to={it.to}
              end={it.end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-3 py-1.5 text-xs ${
                  isActive ? "bg-brand text-white" : "text-gray-600"
                }`
              }
            >
              {it.label}
            </NavLink>
          ))}
        </nav>

        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}