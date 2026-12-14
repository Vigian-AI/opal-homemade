import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { catalogApi } from "../../services/apiService";
import { useAuth } from "../../contexts/AuthContext";
import ProductCard from "../../components/product/ProductCard";
import { Spinner } from "../../components/common/Badges";
import BrandIcon from "../../components/common/BrandIcon";

const highlights = [
  {
    icon: "calendar-preorder",
    title: "Pre-Order H-3",
    desc: "Pesan minimal 3 hari sebelumnya agar kue selalu dipanggang segar.",
  },
  {
    icon: "pickup-box",
    title: "Pickup / Delivery",
    desc: "Pilih ambil langsung di toko atau dikirim sesuai jadwal Anda.",
  },
  {
    icon: "payment-shield",
    title: "DP + Pelunasan",
    desc: "Transfer manual aman dengan verifikasi langsung oleh admin.",
  },
];

export default function Home() {
  const { isCustomerLoggedIn } = useAuth();
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    catalogApi
      .products({ featured: "true" })
      .then(setFeatured)
      .catch(() => setFeatured([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-12">
      <section className="relative overflow-hidden rounded-[4px] border border-gold/40 bg-brand-dark px-6 py-10 text-white md:px-12 md:py-14">
        <div className="bg-brand-pattern pointer-events-none absolute inset-0 opacity-35" />
        <div className="pointer-events-none absolute inset-3 rounded-[2px] border border-white/15" />

        <div className="relative grid items-center gap-8 md:grid-cols-12">
          <div className="md:col-span-7">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <p className="inline-flex items-center gap-1.5 rounded-[3px] border border-gold/50 bg-white/5 px-2.5 py-1 text-xs font-semibold tracking-wide text-gold-light">
                <span className="flex h-4 w-4 items-center justify-center rounded-[2px] bg-white/95">
                  <BrandIcon name="halal-badge" size={13} />
                </span>
                <span>Halal ID33110013528831023</span>
              </p>
              <p className="inline-flex items-center gap-1.5 rounded-[3px] border border-white/25 bg-white/5 px-2.5 py-1 text-xs font-medium tracking-wide text-white/90">
                <span className="flex h-4 w-4 items-center justify-center rounded-[2px] bg-white/95">
                  <BrandIcon name="pirt-badge" size={13} />
                </span>
                <span>P-IRT 3053305010953-28</span>
              </p>
            </div>
            <h1 className="font-serif text-3xl font-bold leading-tight md:text-5xl">
              Kue lembut homemade, dibuat segar untuk momen Anda
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/80 md:text-base">
              Pesan minimal H-3, pilih jadwal pengambilan atau pengiriman, bayar DP lalu lunasi
              sebelum kue diserahkan.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/katalog" className="btn-gold px-6 py-3">
                <BrandIcon name="catalog" size={18} />
                <span>Lihat Katalog</span>
              </Link>
              {isCustomerLoggedIn ? (
                <Link
                  to="/pesanan"
                  className="btn border border-white/40 text-white hover:bg-white/10"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-[2px] bg-white/95">
                    <BrandIcon name="orders-receipt" size={14} />
                  </span>
                  <span>Pesanan Saya</span>
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="btn border border-white/40 text-white hover:bg-white/10"
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-[2px] bg-white/95">
                    <BrandIcon name="customers" size={14} />
                  </span>
                  <span>Masuk / Daftar</span>
                </Link>
              )}
            </div>
          </div>

          <div className="flex justify-center md:col-span-5 md:justify-end">
            <img
              src="/assets/brand/logo-full.svg"
              alt="Homemade Opal Bolu dan Bolen"
              className="w-56 md:w-72"
            />
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {highlights.map(({ icon, title, desc }) => (
          <div
            key={title}
            className="card flex items-start gap-4 border-t-2 border-t-brand p-5 transition-colors hover:border-stone-300"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-stone-200 bg-surface">
              <BrandIcon name={icon} size={24} />
            </div>
            <div>
              <p className="font-serif text-base font-bold text-brand-dark">{title}</p>
              <p className="mt-1 text-sm leading-relaxed text-gray-600">{desc}</p>
            </div>
          </div>
        ))}
      </section>

      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-stone-200 pb-3">
          <div className="flex items-center gap-2.5">
            <BrandIcon name="cake-bolu" size={24} />
            <h2 className="font-serif text-2xl font-bold text-brand-dark md:text-3xl">
              Produk Unggulan
            </h2>
          </div>
          <Link
            to="/katalog"
            className="text-sm font-semibold text-brand hover:text-brand-dark hover:underline"
          >
            Lihat semua katalog &rarr;
          </Link>
        </div>

        {loading ? (
          <Spinner />
        ) : featured.length === 0 ? (
          <p className="text-sm text-gray-500">Belum ada produk unggulan.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
