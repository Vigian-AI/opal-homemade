import { Link, NavLink, Outlet } from "react-router-dom";
import { useCart } from "../../contexts/CartContext";

const navItems = [
  { to: "/", label: "Beranda", end: true },
  { to: "/katalog", label: "Katalog" },
  { to: "/lacak", label: "Lacak Pesanan" },
];

export default function PublicLayout() {
  const { count } = useCart();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <img src="/logo.svg" alt="Homemade Opal" className="h-9 w-9" />
            <span className="font-serif text-lg font-bold text-brand-dark">
              Homemade Opal
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? "bg-brand-light text-brand" : "text-gray-600 hover:bg-gray-100"
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/keranjang" className="btn-outline relative">
              Keranjang
              {count > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-xs font-bold text-brand-dark">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>

      <footer className="border-t border-gray-200 bg-brand-dark text-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:grid-cols-3">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <img src="/logo.svg" alt="logo" className="h-8 w-8" />
              <span className="font-serif text-lg font-bold">Homemade Opal</span>
            </div>
            <p className="text-sm text-white/70">
              Bolu & Bolen homemade, dibuat segar sesuai jadwal Pre-Order.
            </p>
          </div>
          <div className="text-sm text-white/70">
            <p className="mb-2 font-semibold text-white">Tautan</p>
            <p>Katalog</p>
            <p>Lacak Pesanan</p>
            <p>Keranjang</p>
          </div>
          <div className="text-sm text-white/70">
            <p className="mb-2 font-semibold text-white">Pemesanan</p>
            <p>Minimal Pre-Order H-3</p>
            <p>Pickup / Delivery</p>
            <p>DP + Pelunasan</p>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
          © {new Date().getFullYear()} Homemade Opal. All rights reserved.
        </div>
      </footer>
    </div>
  );
}