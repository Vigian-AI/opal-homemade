import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useCart } from "../../contexts/CartContext";
import { useAuth } from "../../contexts/AuthContext";
import BrandIcon from "../common/BrandIcon";

const publicNavItems = [
  { to: "/", label: "Beranda", icon: "home", end: true },
  { to: "/katalog", label: "Katalog", icon: "catalog" },
];

const customerNavItems = [
  { to: "/pesanan", label: "Pesanan", icon: "orders-receipt" },
  { to: "/akun", label: "Pengaturan Akun", icon: "settings" },
];

export default function PublicLayout() {
  const { count } = useCart();
  const { customer, isCustomerLoggedIn, customerLogout } = useAuth();
  const navigate = useNavigate();

  const navItems = isCustomerLoggedIn
    ? [...publicNavItems, ...customerNavItems]
    : publicNavItems;

  const onLogout = () => {
    customerLogout();
    navigate("/");
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white">
        <div className="h-[3px] w-full bg-brand-dark" />
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/assets/brand/logo-compact.svg"
              alt="Homemade Opal"
              className="h-11 w-auto shrink-0"
            />
            <div className="leading-tight">
              <span className="block font-serif text-lg font-bold text-brand-dark">
                Homemade Opal
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-brand">
                Bolu &amp; Bolen
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            {navItems.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 border-b-2 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "border-brand text-brand-dark"
                      : "border-transparent text-gray-600 hover:border-stone-300 hover:text-brand-dark"
                  }`
                }
              >
                <BrandIcon name={n.icon} size={17} />
                <span>{n.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/keranjang" className="btn-outline relative py-2">
              <BrandIcon name="cart" size={18} />
              <span className="hidden sm:inline">Keranjang</span>
              {count > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-[3px] bg-gold px-1 text-xs font-bold text-brand-dark ring-2 ring-white">
                  {count}
                </span>
              )}
            </Link>

            {isCustomerLoggedIn ? (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link
                  to="/akun"
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-stone-200 bg-surface px-3 py-2 text-xs font-semibold text-brand-dark transition hover:border-brand/60"
                  title="Pengaturan Akun"
                >
                  <BrandIcon name="customers" size={16} />
                  <span className="max-w-[110px] truncate">
                    {customer?.name?.split(" ")[0] || "Akun"}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={onLogout}
                  className="btn-ghost px-3 py-2 text-xs"
                >
                  Keluar
                </button>
              </div>
            ) : (
              <Link to="/login" className="btn-primary py-2">
                Masuk
              </Link>
            )}
          </div>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-2 border-t border-stone-200 bg-surface px-3 py-1.5 md:hidden">
          {navItems.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 border-b-2 px-2 py-1 text-xs font-semibold transition-colors ${
                  isActive
                    ? "border-brand text-brand-dark"
                    : "border-transparent text-gray-600 hover:text-brand-dark"
                }`
              }
            >
              <BrandIcon name={n.icon} size={15} />
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:py-8">
        <Outlet />
      </main>

      <footer className="relative overflow-hidden border-t-2 border-gold bg-brand-dark text-white">
        <div className="bg-brand-pattern pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <img
                src="/assets/brand/logo-full.svg"
                alt="Homemade Opal Bolu dan Bolen"
                className="h-20 w-auto"
              />
            </div>
            <p className="text-sm leading-relaxed text-white/75">
              Bolu &amp; Bolen homemade, dibuat segar sesuai jadwal Pre-Order untuk setiap momen
              istimewa Anda.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <p className="inline-flex items-center gap-2 rounded-[3px] border border-gold/45 bg-white/5 px-2.5 py-1 text-xs font-medium tracking-wide text-gold-light">
                <span className="flex h-4 w-4 items-center justify-center rounded-[2px] bg-white/95">
                  <BrandIcon name="halal-badge" size={13} />
                </span>
                <span>Halal ID33110013528831023</span>
              </p>
              <p className="inline-flex items-center gap-2 rounded-[3px] border border-white/20 bg-white/5 px-2.5 py-1 text-xs font-medium tracking-wide text-white/85">
                <span className="flex h-4 w-4 items-center justify-center rounded-[2px] bg-white/95">
                  <BrandIcon name="pirt-badge" size={13} />
                </span>
                <span>P-IRT 3053305010953-28</span>
              </p>
            </div>
          </div>

          <div className="text-sm text-white/75">
            <p className="mb-3 font-serif text-base font-semibold text-gold-light">Tautan</p>
            <ul className="space-y-2">
              <li>
                <Link to="/katalog" className="transition hover:text-gold-bright">
                  Katalog Kue
                </Link>
              </li>
              <li>
                <Link to="/keranjang" className="transition hover:text-gold-bright">
                  Keranjang Belanja
                </Link>
              </li>
              {isCustomerLoggedIn ? (
                <>
                  <li>
                    <Link to="/pesanan" className="transition hover:text-gold-bright">
                      Pesanan &amp; Lacak
                    </Link>
                  </li>
                  <li>
                    <Link to="/akun" className="transition hover:text-gold-bright">
                      Pengaturan Akun
                    </Link>
                  </li>
                </>
              ) : (
                <li>
                  <Link to="/login" className="transition hover:text-gold-bright">
                    Masuk / Daftar Akun
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div className="text-sm text-white/75">
            <p className="mb-3 font-serif text-base font-semibold text-gold-light">
              Informasi Pre-Order
            </p>
            <ul className="space-y-2">
              <li>Minimal Pre-Order H-3</li>
              <li>Tersedia Pickup &amp; Delivery</li>
              <li>Pembayaran DP + Pelunasan</li>
            </ul>
          </div>
        </div>
        <div className="relative border-t border-white/10 py-4 text-center text-xs text-white/55">
          &copy; {new Date().getFullYear()} Homemade Opal — Bolu &amp; Bolen. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
