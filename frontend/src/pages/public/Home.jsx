import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { catalogApi } from "../../services/apiService";
import ProductCard from "../../components/product/ProductCard";
import { Spinner } from "../../components/common/Badges";

export default function Home() {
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
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-brand-dark to-brand-royal px-6 py-14 text-white md:px-12">
        <div className="max-w-xl">
          <p className="mb-2 inline-block rounded-full bg-gold/20 px-3 py-1 text-xs font-medium text-gold">
            Pre-Order Bolu & Bolen
          </p>
          <h1 className="font-serif text-3xl font-bold leading-tight md:text-5xl">
            Kue lembut homemade, dibuat segar untuk momen Anda
          </h1>
          <p className="mt-4 text-white/80">
            Pesan minimal H-3, pilih jadwal pengambilan atau pengiriman, bayar DP lalu
            lunasi sebelum kue diserahkan.
          </p>
          <div className="mt-6 flex gap-3">
            <Link to="/katalog" className="btn-gold">
              Lihat Katalog
            </Link>
            <Link to="/lacak" className="btn border border-white/40 text-white hover:bg-white/10">
              Lacak Pesanan
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ["Pre-Order H-3", "Pesan minimal 3 hari sebelumnya"],
          ["Pickup / Delivery", "Ambil di toko atau dikirim"],
          ["DP + Pelunasan", "Transfer manual, diverifikasi admin"],
        ].map(([t, d]) => (
          <div key={t} className="card p-5">
            <p className="font-semibold text-brand-dark">{t}</p>
            <p className="mt-1 text-sm text-gray-600">{d}</p>
          </div>
        ))}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-bold text-brand-dark">Produk Unggulan</h2>
          <Link to="/katalog" className="text-sm font-medium text-brand hover:underline">
            Lihat semua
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