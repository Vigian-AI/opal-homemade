import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const groups = [
  {
    title: "Dashboard",
    items: [{ to: "/admin", label: "Ringkasan", end: true }],
  },
  {
    title: "Operasional",
    items: [
      { to: "/admin/pesanan", label: "Pesanan" },
      { to: "/admin/pembayaran", label: "Pembayaran" },
      { to: "/admin/jadwal", label: "Jadwal Pre-Order" },
      { to: "/admin/produksi", label: "Produksi" },
      { to: "/admin/pengiriman", label: "Pickup & Delivery" },
    ],
  },
  {
    title: "Master Data",
    items: [
      { to: "/admin/produk", label: "Produk & Kategori" },
      { to: "/admin/pelanggan", label: "Pelanggan" },
      { to: "/admin/ulasan", label: "Ulasan" },
    ],
  },
  {
    title: "Laporan",
    items: [{ to: "/admin/laporan", label: "Penjualan & Keuangan" }],
  },
  {
    title: "Pengaturan",
    items: [{ to: "/admin/pengaturan", label: "Pengaturan Toko" }],
  },
];

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <div className="flex min-h-screen bg-gray-100">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-gray-200 bg-brand-dark text-white md:flex">
        <div className="flex items-center gap-2 px-5 py-5">
          <img src="/logo.svg" alt="logo" className="h-9 w-9" />
          <div>
            <p className="font-serif text-sm font-bold leading-tight">Homemade Opal</p>
            <p className="text-[11px] text-white/60">Admin System</p>
          </div>
        </div>
        <nav className="flex-1 space-y-4 overflow-y-auto px-3 pb-4">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-white/40">
                {g.title}
              </p>
              {g.items.map((it) => (
                <NavLink
                  key={it.to}
                  to={it.to}
                  end={it.end}
                  className={({ isActive }) =>
                    `block rounded-lg px-3 py-2 text-sm ${
                      isActive ? "bg-white/15 font-medium text-white" : "text-white/70 hover:bg-white/10"
                    }`
                  }
                >
                  {it.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3">
          <div className="md:hidden">
            <Link to="/" className="font-serif font-bold text-brand-dark">
              Opal Admin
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